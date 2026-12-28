import { Context, type Duration } from 'effect';

export const RequestTimeout = Context.Reference<Duration.Input>(
  '@cave-stack/contracts/lib/request-policy/RequestTimeout',
  { defaultValue: () => '10 seconds' },
);

export const Idempotent = Context.Reference<boolean>(
  '@cave-stack/contracts/lib/request-policy/Idempotent',
  { defaultValue: () => false },
);
