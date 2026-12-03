import { assert, it } from '@effect/vitest';
import { Effect, Fiber, Layer } from 'effect';
import { HttpClient } from 'effect/http';
import { TestClock } from 'effect/testing';
import { Query } from 'effect/ui';

import { AppRpcClient } from '#internal/AppRpcClient.ts';
import { requestTimeout } from '#lib/rpc/RequestPolicy.ts';
import { Todos } from '#modules/Todo/Todos.ts';

const silentBackend = Layer.merge(Todos.layer, Query.layer()).pipe(
  Layer.provide(AppRpcClient.layerHttp('http://backend.test')),
  Layer.provide(
    Layer.succeed(
      HttpClient.HttpClient,
      HttpClient.make(() => Effect.never),
    ),
  ),
);

it.effect('gives up on a request the server never answers', () =>
  Effect.gen(function* () {
    const todos = yield* Todos;
    const request = yield* Effect.forkChild(Effect.flip(todos({})));
    yield* TestClock.adjust(requestTimeout);
    const error = yield* Fiber.join(request);
    assert.strictEqual(error._tag, 'RpcClientError');
  }).pipe(Effect.provide(silentBackend)),
);
