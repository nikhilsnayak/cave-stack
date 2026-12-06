import { assert, it, vi } from '@effect/vitest';
import { Effect, Fiber, Layer } from 'effect';
import { HttpClient } from 'effect/http';
import { TestClock } from 'effect/testing';
import { Query } from 'effect/ui';

import { requestTimeout } from '#lib/rpc/RequestPolicy.ts';

import { AppRpcClient } from './AppRpcClient.ts';
import { Todos } from './modules/Todo/Queries.ts';

vi.stubGlobal('location', { origin: 'http://app.test', pathname: '/' });

const silentBackend = Layer.merge(Todos.layer, Query.layer()).pipe(
  Layer.provide(AppRpcClient.layerHttp),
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
