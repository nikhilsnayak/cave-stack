import { tester } from '#lib/tester.ts';

import { preferUnionGuards } from './prefer-union-guards.ts';

tester.run('prefer-union-guards', preferUnionGuards, {
  valid: [
    'Model.guards.Failed(model);',
    "assert.strictEqual(model._tag, 'Idle');",
    'a._tag === b._tag;',
  ],
  invalid: [
    "model._tag === 'Failed';",
    "'Failed' !== model._tag;",
    "maybe?._tag === 'Failed';",
  ].map((code) => ({
    code,
    errors: [{ messageId: 'useGuard' }],
  })),
});
