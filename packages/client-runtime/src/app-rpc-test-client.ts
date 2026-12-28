import { AppRpcs } from '@cave-stack/contracts/app-rpcs';
import { RpcDefectBoundaryMiddleware } from '@cave-stack/contracts/lib/middleware';
import { Effect, Layer } from 'effect';
import { RpcTest, type Rpc, type RpcGroup } from 'effect/rpc';

type AppRpcHandlers = {
  readonly [Current in RpcGroup.Rpcs<typeof AppRpcs> as Current['_tag']]: Rpc.ToHandlerFn<
    Current,
    never
  >;
};

function unexpectedRpc() {
  return Effect.die(new Error('Unexpected RPC.'));
}

const unusedHandlers: AppRpcHandlers = {
  'Todo.List': unexpectedRpc,
  'Todo.Create': unexpectedRpc,
  'Todo.SetStatus': unexpectedRpc,
  'Todo.Delete': unexpectedRpc,
};

const PassThroughMiddlewareLayer = Layer.succeed(RpcDefectBoundaryMiddleware, (effect) => effect);

export function appRpcTestClient(handlers: Partial<AppRpcHandlers>) {
  return RpcTest.makeClient(AppRpcs).pipe(
    // oxlint-disable-next-line effecttsgo/strict-effect-provide -- RpcTest.makeClient needs the handlers provided
    Effect.provide(
      AppRpcs.toLayer({ ...unusedHandlers, ...handlers }).pipe(
        Layer.provideMerge(PassThroughMiddlewareLayer),
      ),
    ),
  );
}
