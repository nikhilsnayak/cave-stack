import { tester } from '#lib/tester.ts';

import { preferNamedCombinators } from './prefer-named-combinators.ts';

tester.run('prefer-named-combinators', preferNamedCombinators, {
  valid: [
    'Option.match({ onNone: () => 0, onSome: (a) => a + 1 })',
    'Result.match({ onFailure: () => 1, onSuccess: () => 2 })',
    'Option.match({ onNone: () => null, onSome: (a) => a })',
    'Option.match({ onNone: () => [], onSome: (a) => [a] })',
    'Result.match({ onFailure: (e) => Effect.fail(e), onSuccess: Effect.succeed })',
  ],
  invalid: [
    'Option.match({ onNone: () => [], onSome: (a) => [a.b] })',
    'Option.match({ onNone: () => null, onSome: (a) => a.b })',
    'Option.match({ onNone: () => undefined, onSome: (a) => f(a) })',
    'Result.match({ onFailure: (e) => Effect.fail(wrap(e)), onSuccess: Effect.succeed })',
  ].map((code) => ({ code, errors: [{ messageId: 'useNamed' }] })),
});
