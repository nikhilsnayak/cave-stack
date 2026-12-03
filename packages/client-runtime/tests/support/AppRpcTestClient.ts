import { AppRpcs } from '@cave-stack/contracts/AppRpcs';
import { RpcDefectBoundaryMiddleware } from '@cave-stack/contracts/lib/Middleware';
import { Effect, Layer } from 'effect';
import { type Rpc, type RpcGroup, RpcTest } from 'effect/rpc';

type AppRpcHandlers = {
  readonly [Current in RpcGroup.Rpcs<typeof AppRpcs> as Current['_tag']]: Rpc.ToHandlerFn<
    Current,
    never
  >;
};

const unexpected = new Error('Unexpected RPC.');

const unusedHandlers: Record<string, () => Effect.Effect<never>> = Object.fromEntries(
  Array.from(AppRpcs.requests.keys(), (tag) => [tag, () => Effect.die(unexpected)]),
);

const passThroughMiddleware = Layer.succeed(RpcDefectBoundaryMiddleware, (effect) => effect);

export const appRpcTestClient = <const Handlers extends Partial<AppRpcHandlers>>(
  handlers: Handlers,
) =>
  RpcTest.makeClient(AppRpcs).pipe(
    Effect.provide(
      AppRpcs.toLayer({ ...unusedHandlers, ...handlers } as AppRpcHandlers).pipe(
        Layer.provideMerge(passThroughMiddleware),
      ),
    ),
  );
