import { Effect, Predicate, String } from 'effect';
import { SqlError } from 'effect/sql';

const retries = 5;

export function retryOnConflict(constraint: string) {
  return <A, E, R>(effect: Effect.Effect<A, E, R>) =>
    effect.pipe(
      Effect.retry({
        while: (error) =>
          SqlError.isSqlError(error) &&
          Predicate.isError(error.reason.cause) &&
          String.includes(error.reason.cause.message, constraint),
        times: retries,
      }),
    );
}
