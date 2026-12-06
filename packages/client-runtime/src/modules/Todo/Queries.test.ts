import { assert, it, vi } from '@effect/vitest';
import { Effect, Fiber, Layer, Ref } from 'effect';
import { HttpClient, HttpClientError } from 'effect/http';
import { TestClock } from 'effect/testing';
import { Query } from 'effect/ui';

import { requestErrorMessage } from '#lib/rpc/RequestError.ts';

import { AppRpcClient } from '../../AppRpcClient.ts';
import { Todos } from './Queries.ts';

vi.stubGlobal('location', { origin: 'http://app.test', pathname: '/' });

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
          Layer.provide(AppRpcClient.layerHttp),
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
