import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import { appRpcTestClient } from '@cave-stack/client-runtime/AppRpcTestClient';
import { InternalServerError } from '@cave-stack/contracts/lib/Errors';
import type { Todo } from '@cave-stack/contracts/modules/Todo/Schemas';
import { assert, layer } from '@effect/vitest';
import { Array, Effect, Layer, Ref } from 'effect';
import { Query, UiStruct } from 'effect/ui';
import { Story } from 'effect/ui/testing';

import { openTodo } from './Fixtures.ts';
import { Todos } from './Queries.ts';
import { CreateTodo, TodoFormLogic, TodoFormMessage, TodoFormModel } from './TodoFormLogic.ts';

const errorId = '0193a1b2-0000-7000-8000-0000000000ff';

const minimumStatesExplored = 10;

const StoringBackendLayer = Layer.effect(
  AppRpcClient,
  Effect.gen(function* () {
    const stored = yield* Ref.make<ReadonlyArray<Todo>>([]);

    return yield* appRpcTestClient({
      'Todo.List': () => Ref.get(stored),
      'Todo.Create': ({ title }) => {
        const todo = UiStruct.evolve(openTodo, { title });
        return Ref.update(stored, (todos) => [todo, ...todos]).pipe(Effect.as(todo));
      },
    });
  }),
);

layer(
  Layer.mergeAll(Todos.layer, CreateTodo.layer).pipe(
    Layer.provide(StoringBackendLayer),
    Layer.provideMerge(Query.layer()),
  ),
)('TodoFormLogic', (it) => {
  it.effect('refuses a blank title', () =>
    Effect.gen(function* () {
      const story = yield* Story.make(TodoFormLogic, {});
      story
        .send(TodoFormMessage.UpdatedTitle({ title: '   ' }))
        .send(TodoFormMessage.SubmittedForm())
        .expectNone();
      assert.strictEqual(story.model._tag, 'Idle');
    }),
  );

  it.effect('creates a todo with the trimmed title and starts over', () =>
    Effect.gen(function* () {
      const story = yield* Story.make(TodoFormLogic, {});
      story
        .send(TodoFormMessage.UpdatedTitle({ title: `  ${openTodo.title} ` }))
        .send(TodoFormMessage.SubmittedForm())
        .expectExact(CreateTodo);
      assert.deepStrictEqual(story.pending[0]?.command.args, { title: openTodo.title });
      assert.strictEqual(story.model._tag, 'Submitting');
      story.resolve(CreateTodo, openTodo);
      assert.strictEqual(story.model._tag, 'Idle');
      assert.strictEqual(story.model.form.values.title, '');
    }),
  );

  it.effect('keeps the title and quotes the reference when the server fails', () =>
    Effect.gen(function* () {
      const story = yield* Story.make(TodoFormLogic, {});
      story
        .send(TodoFormMessage.UpdatedTitle({ title: openTodo.title }))
        .send(TodoFormMessage.SubmittedForm())
        .fail(CreateTodo, InternalServerError.make({ errorId }));
      assert.strictEqual(story.model.form.values.title, openTodo.title);
      assert(TodoFormModel.guards.Failed(story.model));
      assert.deepStrictEqual(story.model.error, InternalServerError.make({ errorId }));
    }),
  );

  it('never runs two creates at once or shows Adding… without one', () => {
    const { states } = Story.explore(
      TodoFormLogic,
      {},
      {
        messages: [
          TodoFormMessage.UpdatedTitle({ title: openTodo.title }),
          TodoFormMessage.UpdatedTitle({ title: ' ' }),
          TodoFormMessage.SubmittedForm(),
        ],
        commands: [
          [CreateTodo, { success: [openTodo], error: [InternalServerError.make({ errorId })] }],
        ],
        invariant: ({ model, pending }) =>
          TodoFormModel.guards.Submitting(model)
            ? pending.length === 1
            : Array.isReadonlyArrayEmpty(pending),
        depth: 8,
      },
    );
    assert.isAbove(states, minimumStatesExplored);
  });

  it.effect('refetches the list after creating a todo', () =>
    Effect.gen(function* () {
      const todos = yield* Todos;
      const before = yield* todos({});
      const created = yield* CreateTodo.make({ title: 'Ship it' }).effect;
      const after = yield* todos({});
      assert.deepStrictEqual(before, []);
      assert.deepStrictEqual(after, [created]);
    }),
  );
});
