import { AppRpcs, AppRpcSerialization, rpcPath } from '@cave-stack/contracts/AppRpcs';
import { InternalServerError } from '@cave-stack/contracts/InternalServerError';
import { Context, Effect, Layer, Schedule, Schema } from 'effect';
import { RpcClient, RpcClientError } from 'effect/rpc';

export class AppRpcClient extends Context.Service<AppRpcClient>()(
  '@cave-stack/client-runtime/AppRpcClient',
  { make: RpcClient.make(AppRpcs) },
) {
  static readonly layer = Layer.effect(this, this.make);

  static readonly layerHttp = (backendUrl: string) =>
    this.layer.pipe(
      Layer.provide(
        RpcClient.layerProtocolHttp({ url: `${backendUrl.replace(/\/+$/, '')}${rpcPath}` }),
      ),
      Layer.provide(AppRpcSerialization),
    );
}

export const RequestError = Schema.Union([InternalServerError, RpcClientError.RpcClientError]);
export type RequestError = typeof RequestError.Type;

export const requestTimeout = '10 seconds';

const clientFailure = (message: string, cause: unknown) =>
  new RpcClientError.RpcClientError({
    reason: new RpcClientError.RpcClientDefect({ message, cause }),
  });

export const catchResponseDefects = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  effect.pipe(
    Effect.catchDefect((defect) =>
      Effect.logError(defect).pipe(
        Effect.andThen(Effect.fail(clientFailure('The response could not be read.', defect))),
      ),
    ),
  );

const isUnreachable = (error: RpcClientError.RpcClientError) =>
  error.reason._tag === 'HttpError' && error.reason.kind === 'TransportError';

const isRpcClientError = Schema.is(RpcClientError.RpcClientError);

const isRetryable = (error: unknown) => isRpcClientError(error) && isUnreachable(error);

const retrySchedule = Schedule.exponential('200 millis').pipe(Schedule.jittered);

export const withRequestPolicy = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  effect.pipe(
    Effect.retry({ schedule: retrySchedule, times: 2, while: isRetryable }),
    Effect.timeoutOrElse({
      duration: requestTimeout,
      orElse: () => Effect.fail(clientFailure('The server did not answer in time.', null)),
    }),
    catchResponseDefects,
  );

export const requestErrorMessage = (error: RequestError) => {
  if (error._tag === 'InternalServerError') {
    return `Something went wrong on our side. Reference ${error.errorId}.`;
  }
  return isUnreachable(error)
    ? "Couldn't reach the server. Check your connection and try again."
    : 'Something went wrong. Try again.';
};
