import plugin from '@cave-stack/oxlint-plugin';
import { RuleTester } from 'vite-plus/lint/plugins-dev';
import { describe, it } from 'vite-plus/test';

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run('no-inline-yield', plugin.rules['no-inline-yield'], {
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

tester.run('no-nested-function-declaration', plugin.rules['no-nested-function-declaration'], {
  valid: [
    'function topLevel() {}',
    'function outer() { const inner = () => 1; return inner(); }',
    'function outer() { function* values() { yield 1; } }',
  ],
  invalid: [
    {
      code: 'const outer = () => { if (enabled) { function inner() {} } };',
      errors: [{ messageId: 'useArrow' }],
    },
  ],
});
