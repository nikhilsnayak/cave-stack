import { tester } from '#lib/tester.ts';

import { preferGenForSequences } from './prefer-gen-for-sequences.ts';

tester.run('prefer-gen-for-sequences', preferGenForSequences, {
  valid: ['x.pipe(Effect.andThen(y), Effect.map(f));', 'x.pipe(Effect.tap(f), Effect.orDie);'],
  invalid: [
    {
      code: 'x.pipe(Effect.andThen(y), Effect.flatMap(f));',
      errors: [{ messageId: 'useGen' }],
    },
  ],
});
