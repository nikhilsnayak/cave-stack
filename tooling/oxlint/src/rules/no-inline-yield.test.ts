import { tester } from '#lib/tester.ts';

import { noInlineYield } from './no-inline-yield.ts';

tester.run('no-inline-yield', noInlineYield, {
  valid: [
    'function* run() { yield* task; }',
    'function* run() { const result = yield* task; return result; }',
    'function* run() { let result; result = yield* task; }',
    'function* run() { return yield* task; }',
    'function* run() { consume(yield task); }',
  ],
  invalid: [
    { code: 'function* run() { consume(yield* task); }', errors: [{ messageId: 'bindYield' }] },
  ],
});
