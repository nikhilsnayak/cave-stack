import { TodoNotFound } from '@cave-stack/contracts/modules/Todo/Errors';
import { type Todo, TodoId } from '@cave-stack/contracts/modules/Todo/Schemas';
import { assert, it } from '@effect/vitest';
import { Effect, Fiber, Layer, Ref } from 'effect';
import { HttpClient, HttpClientError } from 'effect/http';
import { TestClock } from 'effect/testing';
import { Query } from 'effect/ui';

import { requestErrorMessage } from '#lib/rpc/RequestError.ts';
import { CreateTodo, DeleteTodo, SetTodoStatus, Todos } from '#modules/Todo/Todos.ts';

import { AppRpcClient } from '../src/AppRpcClient.ts';
import { appRpcTestClient } from './support/AppRpcTestClient.ts';
import { openTodo } from './support/todos.ts';

const missing = TodoId.make('00000000-0000-4000-8000-000000000000');

const commandsOver = (backend: Layer.Layer<AppRpcClient>) =>
  Layer.mergeAll(Todos.layer, CreateTodo.layer, SetTodoStatus.layer, DeleteTodo.layer).pipe(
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
    }).pipe(Effect.provide(commandsOver(backend)));
  }),
);

it.effect('treats a status change on a deleted todo as done', () =>
  SetTodoStatus.make({ todoId: missing, status: 'done' }).effect.pipe(
    Effect.map((result) => assert.isUndefined(result)),
    Effect.provide(
      commandsOver(
        Layer.effect(
          AppRpcClient,
          appRpcTestClient({
            'Todo.SetStatus': ({ todoId }) => Effect.fail(new TodoNotFound({ todoId })),
          }),
        ),
      ),
    ),
  ),
);

it.effect('treats deleting a deleted todo as done', () =>
  DeleteTodo.make({ todoId: missing }).effect.pipe(
    Effect.map((result) => assert.isUndefined(result)),
    Effect.provide(
      commandsOver(
        Layer.effect(
          AppRpcClient,
          appRpcTestClient({
            'Todo.Delete': ({ todoId }) => Effect.fail(new TodoNotFound({ todoId })),
          }),
        ),
      ),
    ),
  ),
);

it.effect('retries a request that never reached the server, then gives up', () =>
  Effect.gen(function* () {
    const attempts = yield* Ref.make(0);
    const unreachable = HttpClient.make((request) =>
      Ref.update(attempts, (n) => n + 1).pipe(
        Effect.andThen(
          Effect.fail(
            new HttpClientError.HttpClientError({
              reason: new HttpClientError.TransportError({ request }),
            }),
          ),
        ),
      ),
    );
    const error = yield* Effect.gen(function* () {
      const todos = yield* Todos;
      const request = yield* Effect.forkChild(Effect.flip(todos({})));
      yield* TestClock.adjust('5 seconds');
      return yield* Fiber.join(request);
    }).pipe(
      Effect.provide(
        Layer.merge(Todos.layer, Query.layer()).pipe(
          Layer.provide(AppRpcClient.layerHttp('http://backend.test')),
          Layer.provide(Layer.succeed(HttpClient.HttpClient, unreachable)),
        ),
      ),
    );
    const attempted = yield* Ref.get(attempts);
    assert.strictEqual(attempted, 3);
    assert.strictEqual(
      requestErrorMessage(error),
      "Couldn't reach the server. Check your connection and try again.",
    );
  }),
);
