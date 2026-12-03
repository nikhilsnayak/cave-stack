import { Effect, Schedule, Schema } from 'effect';
import { RpcClientError } from 'effect/rpc';

import { isUnreachable } from './RequestError.ts';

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
