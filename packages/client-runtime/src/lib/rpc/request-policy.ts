import { Idempotent, RequestTimeout } from '@cave-stack/contracts/lib/request-policy';
import { Context, Effect, Predicate, Schedule, Schema } from 'effect';
import { RpcClientError } from 'effect/rpc';

function clientFailure(message: string, cause: unknown) {
  return RpcClientError.RpcClientError.make({
    reason: RpcClientError.RpcClientDefect.make({ message, cause }),
  });
}

function catchResponseDefects<A, E, R>(effect: Effect.Effect<A, E, R>) {
  return effect.pipe(
    Effect.catchDefect((defect) =>
      Effect.logError(defect).pipe(
        Effect.andThen(Effect.fail(clientFailure('The response could not be read.', defect))),
      ),
    ),
  );
}

const isRpcClientError = Schema.is(RpcClientError.RpcClientError);

function isRetryable(error: unknown) {
  return (
    isRpcClientError(error) &&
    Predicate.isTagged(error.reason, 'HttpError') &&
    error.reason.kind === 'TransportError'
  );
}

const retrySchedule = Schedule.exponential('200 millis').pipe(Schedule.jittered);

export function withRequestPolicy(annotations: Context.Context<never>) {
  return <A, E, R>(effect: Effect.Effect<A, E, R>) =>
    effect.pipe(
      Effect.retry({
        schedule: retrySchedule,
        times: 2,
        while: (error) => Context.get(annotations, Idempotent) && isRetryable(error),
      }),
      Effect.timeoutOrElse({
        duration: Context.get(annotations, RequestTimeout),
        orElse: () => Effect.fail(clientFailure('The server did not answer in time.', null)),
      }),
      catchResponseDefects,
    );
}
