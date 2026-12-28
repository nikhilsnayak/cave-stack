import { AppRpcClient } from '@cave-stack/client-runtime/app-rpc-client';
import { Todos } from '@cave-stack/client-runtime/modules/todo/queries';
import { CreateTodo } from '@cave-stack/client-runtime/modules/todo/todo-form-logic';
import { assert, layer, vi } from '@effect/vitest';
import { Context, Effect, Fiber, Layer, Number, Ref } from 'effect';
import { HttpClient, HttpClientError } from 'effect/http';
import { TestClock } from 'effect/testing';
import { Query } from 'effect/ui';

vi.stubGlobal('location', { origin: 'http://app.test', pathname: '/' });

const RequestsLayer = Layer.mergeAll(Todos.layer, CreateTodo.layer).pipe(
  Layer.provideMerge(Query.layer()),
  Layer.provide(AppRpcClient.layerHttp),
);

const SilentServerLayer = Layer.succeed(
  HttpClient.HttpClient,
  HttpClient.make(() => Effect.never),
);

layer(RequestsLayer.pipe(Layer.provide(SilentServerLayer)), { buildPerTest: true })(
  'AppRpcClient against a silent server',
  (it) => {
    it.effect('gives up on a request the server never answers', () =>
      Effect.gen(function* () {
        const todos = yield* Todos;
        const request = yield* todos({}).pipe(Effect.flip, Effect.forkChild);
        yield* TestClock.adjust('10 seconds');
        const error = yield* Fiber.join(request);
        assert.strictEqual(error._tag, 'RpcClientError');
      }),
    );

    it.effect('gives up on a create the server never answers', () =>
      Effect.gen(function* () {
        const create = CreateTodo.make({ title: 'Ship it' }).effect;
        const request = yield* create.pipe(Effect.flip, Effect.forkChild);
        yield* TestClock.adjust('10 seconds');
        const error = yield* Fiber.join(request);
        assert.strictEqual(error._tag, 'RpcClientError');
      }),
    );
  },
);

class Attempts extends Context.Service<Attempts, Ref.Ref<number>>()(
  '@cave-stack/client-runtime/app-rpc-client.test/Attempts',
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
  RequestsLayer.pipe(Layer.provide(UnreachableServerLayer), Layer.provideMerge(Attempts.layer)),
  { buildPerTest: true },
)('AppRpcClient against an unreachable server', (it) => {
  it.effect('never repeats a create', () =>
    Effect.gen(function* () {
      const create = CreateTodo.make({ title: 'Ship it' }).effect;
      const request = yield* create.pipe(Effect.flip, Effect.forkChild);
      yield* TestClock.adjust('5 seconds');
      yield* Fiber.join(request);
      const attempts = yield* Attempts;
      const attempted = yield* Ref.get(attempts);
      assert.strictEqual(attempted, 1);
    }),
  );
});
