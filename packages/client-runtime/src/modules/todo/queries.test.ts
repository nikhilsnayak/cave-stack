import { AppRpcClient } from '@cave-stack/client-runtime/app-rpc-client';
import { assert, layer, vi } from '@effect/vitest';
import { Context, Effect, Fiber, Layer, Number, Ref } from 'effect';
import { HttpClient, HttpClientError } from 'effect/http';
import { TestClock } from 'effect/testing';
import { Query } from 'effect/ui';

import { requestErrorMessage } from '#lib/rpc/request-error.ts';

import { Todos } from './queries.ts';

vi.stubGlobal('location', { origin: 'http://app.test', pathname: '/' });

const attemptsBeforeGivingUp = 3;

class Attempts extends Context.Service<Attempts, Ref.Ref<number>>()(
  '@cave-stack/client-runtime/modules/todo/queries.test/Attempts',
) {
  static readonly layer = Layer.effect(this, Ref.make(0));
}

const UnreachableServerLayer = Layer.effect(
  HttpClient.HttpClient,
  Effect.gen(function* () {
    const attempts = yield* Attempts;

    return HttpClient.make((request) =>
      Ref.update(attempts, Number.increment).pipe(
        Effect.andThen(
          Effect.fail(
            new HttpClientError.HttpClientError({
              reason: new HttpClientError.TransportError({ request }),
            }),
          ),
        ),
      ),
    );
  }),
);

layer(
  Layer.mergeAll(Todos.layer, Query.layer()).pipe(
    Layer.provide(AppRpcClient.layerHttp),
    Layer.provide(UnreachableServerLayer),
    Layer.provideMerge(Attempts.layer),
  ),
)('Todos against an unreachable server', (it) => {
  it.effect('retries a request that never reached the server, then gives up', () =>
    Effect.gen(function* () {
      const todos = yield* Todos;
      const request = yield* todos({}).pipe(Effect.flip, Effect.forkChild);
      yield* TestClock.adjust('5 seconds');
      const error = yield* Fiber.join(request);
      const attempts = yield* Attempts;
      const attempted = yield* Ref.get(attempts);
      assert.strictEqual(attempted, attemptsBeforeGivingUp);
      assert.strictEqual(
        requestErrorMessage(error),
        "Couldn't reach the server. Check your connection and try again.",
      );
    }),
  );
});
