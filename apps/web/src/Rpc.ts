import { AppRpcs, AppUnavailable } from '@cave-stack/contracts/AppRpcs';
import { Context, Effect, Layer } from 'effect';
import { RpcClient } from 'effect/rpc';

export class AppRpcClient extends Context.Service<AppRpcClient>()('@cave-stack/web/AppRpcClient', {
  make: RpcClient.make(AppRpcs),
}) {
  static readonly layer = Layer.effect(this, this.make);
}

export const recoverRpcDefect = Effect.catchDefect((cause) =>
  Effect.logError(cause).pipe(Effect.andThen(Effect.fail(new AppUnavailable()))),
);

export const libraryReadTimeout = Effect.timeoutOrElse({
  duration: '10 seconds',
  orElse: () => Effect.fail(new AppUnavailable()),
});
