import { InternalServerError } from '@cave-stack/contracts/lib/Errors';
import { type Todo } from '@cave-stack/contracts/modules/Todo/Schemas';
import { assert, describe, it } from '@effect/vitest';
import { Effect, Layer, Ref } from 'effect';
import { Query } from 'effect/ui';
import { Story } from 'effect/ui/testing';

import { AppRpcClient } from '../../AppRpcClient.ts';
import { appRpcTestClient } from '../../AppRpcTestClient.ts';
import { openTodo } from './Fixtures.ts';
import { Todos } from './Queries.ts';
import { CreateTodo, TodoFormLogic, TodoFormMessage } from './TodoFormLogic.ts';

const errorId = '0193a1b2-0000-7000-8000-0000000000ff';

describe('TodoFormLogic', () => {
  it.effect('refuses a blank title', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoFormLogic, {});
      s.send(TodoFormMessage.UpdatedTitle({ title: '   ' }))
        .send(TodoFormMessage.RequestedCreateTodo())
        .expectNone();
      assert.strictEqual(s.model.submission._tag, 'Idle');
    }),
  );

  it.effect('creates a todo with the trimmed title and starts over', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoFormLogic, {});
      s.send(TodoFormMessage.UpdatedTitle({ title: `  ${openTodo.title} ` }))
        .send(TodoFormMessage.RequestedCreateTodo())
        .expectExact(CreateTodo);
      assert.deepStrictEqual(s.pending[0]?.command.args, { title: openTodo.title });
      assert.strictEqual(s.model.submission._tag, 'Saving');
      s.resolve(CreateTodo, openTodo);
      assert.strictEqual(s.model.submission._tag, 'Idle');
      assert.strictEqual(s.model.form.values.title, '');
    }),
  );

  it.effect('keeps the title and quotes the reference when the server fails', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoFormLogic, {});
      s.send(TodoFormMessage.UpdatedTitle({ title: openTodo.title }))
        .send(TodoFormMessage.RequestedCreateTodo())
        .fail(CreateTodo, new InternalServerError({ errorId }));
      assert.strictEqual(s.model.form.values.title, openTodo.title);
      assert.deepStrictEqual(s.model.submission, {
        _tag: 'Failed',
        error: new InternalServerError({ errorId }),
      });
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
          TodoFormMessage.RequestedCreateTodo(),
        ],
        commands: [
          [CreateTodo, { success: [openTodo], error: [new InternalServerError({ errorId })] }],
        ],
        invariant: ({ model, pending }) =>
          pending.length <= 1 && (model.submission._tag === 'Saving') === (pending.length === 1),
        depth: 8,
      },
    );
    assert.isAbove(states, 10);
  });
});

const over = (backend: Layer.Layer<AppRpcClient>) =>
  Layer.mergeAll(Todos.layer, CreateTodo.layer).pipe(
    Layer.provide(backend),
    Layer.provideMerge(Query.layer()),
  );

it.effect('refetches the list after creating a todo', () =>
  Effect.gen(function* () {
    const stored = yield* Ref.make<ReadonlyArray<Todo>>([]);
    const backend = Layer.effect(
      AppRpcClient,
      appRpcTestClient({
        'Todo.List': () => Ref.get(stored),
        'Todo.Create': ({ title }) => {
          const todo = { ...openTodo, title };
          return Ref.update(stored, (todos) => [todo, ...todos]).pipe(Effect.as(todo));
        },
      }),
    );
    yield* Effect.gen(function* () {
      const todos = yield* Todos;
      const before = yield* todos({});
      const created = yield* CreateTodo.make({ title: 'Ship it' }).effect;
      const after = yield* todos({});
      assert.deepStrictEqual(before, []);
      assert.deepStrictEqual(after, [created]);
    }).pipe(Effect.provide(over(backend)));
  }),
);
