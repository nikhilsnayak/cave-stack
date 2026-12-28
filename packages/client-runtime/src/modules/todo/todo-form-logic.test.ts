import { AppRpcClient } from '@cave-stack/client-runtime/app-rpc-client';
import { appRpcTestClient } from '@cave-stack/client-runtime/app-rpc-test-client';
import type { Todo } from '@cave-stack/contracts/modules/todo/schemas';
import { assert, layer } from '@effect/vitest';
import { Array, Effect, Layer, Ref } from 'effect';
import { Query, UiStruct } from 'effect/ui';
import { Story } from 'effect/ui/testing';

import { openTodo, serverError } from './fixtures.ts';
import { Todos } from './queries.ts';
import {
  CreateTodo,
  TodoFormEvents,
  TodoFormLogic,
  TodoFormMessage,
  TodoFormModel,
} from './todo-form-logic.ts';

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
        .emitted(TodoFormEvents.StartedSave())
        .expectExact(CreateTodo);
      assert.deepStrictEqual(story.pending[0]?.command.args, { title: openTodo.title });
      assert.strictEqual(story.model._tag, 'Submitting');
      story.resolve(CreateTodo, openTodo).emitted(TodoFormEvents.SucceededSave());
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
        .emitted(TodoFormEvents.StartedSave())
        .fail(CreateTodo, serverError)
        .emitted(TodoFormEvents.FailedSave());
      assert.strictEqual(story.model.form.values.title, openTodo.title);
      assert(TodoFormModel.guards.Failed(story.model));
      assert.deepStrictEqual(story.model.error, serverError);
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
        commands: [[CreateTodo, { success: [openTodo], error: [serverError] }]],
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
