import { EffectDrizzleQueryError } from 'drizzle-orm/effect-core';
import { Effect, Schema } from 'effect';

const isQueryError = Schema.is(EffectDrizzleQueryError);

export const dieOnDatabaseFailure =
  (operation: string) =>
  <A, E, R>(effect: Effect.Effect<A, E, R>) =>
    effect.pipe(
      Effect.catchIf(isQueryError, (error) =>
        Effect.die(new Error(`Database failure in ${operation}.`, { cause: error })),
      ),
    );
