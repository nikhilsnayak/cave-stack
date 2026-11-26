import { AppUnavailable } from '@cave-stack/contracts/AppRpcs';
import { Effect } from 'effect';

export const unavailable = (error: unknown) =>
  Effect.logError(error).pipe(Effect.andThen(Effect.fail(new AppUnavailable())));
