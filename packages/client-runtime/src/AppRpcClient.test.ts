import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import { Todos } from '@cave-stack/client-runtime/modules/Todo/Queries';
import { CreateTodo } from '@cave-stack/client-runtime/modules/Todo/TodoFormLogic';
import { assert, layer, vi } from '@effect/vitest';
import { Effect, Fiber, Layer } from 'effect';
import { HttpClient } from 'effect/http';
import { TestClock } from 'effect/testing';
import { Query } from 'effect/ui';

import { requestTimeout } from '#lib/rpc/RequestPolicy.ts';

vi.stubGlobal('location', { origin: 'http://app.test', pathname: '/' });

const SilentBackendLayer = Layer.mergeAll(Todos.layer, CreateTodo.layer).pipe(
  Layer.provideMerge(Query.layer()),
  Layer.provide(AppRpcClient.layerHttp),
  Layer.provide(
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make(() => Effect.never),
    ),
  ),
);

layer(SilentBackendLayer, { buildPerTest: true })('AppRpcClient against a silent server', (it) => {
  it.effect('gives up on a request the server never answers', () =>
    Effect.gen(function* () {
      const todos = yield* Todos;
      const request = yield* todos({}).pipe(Effect.flip, Effect.forkChild);
      yield* TestClock.adjust(requestTimeout);
      const error = yield* Fiber.join(request);
      assert.strictEqual(error._tag, 'RpcClientError');
    }),
  );

  it.effect('gives up on a create the server never answers', () =>
    Effect.gen(function* () {
      const create = CreateTodo.make({ title: 'Ship it' }).effect;
      const request = yield* create.pipe(Effect.flip, Effect.forkChild);
      yield* TestClock.adjust(requestTimeout);
      const error = yield* Fiber.join(request);
      assert.strictEqual(error._tag, 'RpcClientError');
    }),
  );
});
