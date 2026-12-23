import { Effect, Schedule, Schema } from 'effect';
import { RpcClientError } from 'effect/rpc';

import { isUnreachable } from './RequestError.ts';

export const requestTimeout = '10 seconds';

const clientFailure = (message: string, cause: unknown) =>
  RpcClientError.RpcClientError.make({
    reason: RpcClientError.RpcClientDefect.make({ message, cause }),
  });

const catchResponseDefects = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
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

export const withRequestTimeout = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  effect.pipe(
    Effect.timeoutOrElse({
      duration: requestTimeout,
      orElse: () => Effect.fail(clientFailure('The server did not answer in time.', null)),
    }),
    catchResponseDefects,
  );

export const withRequestPolicy = <A, E, R>(effect: Effect.Effect<A, E, R>) =>
  effect.pipe(
    Effect.retry({ schedule: retrySchedule, times: 2, while: isRetryable }),
    withRequestTimeout,
  );
