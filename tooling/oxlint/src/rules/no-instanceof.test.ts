import { tester } from '#lib/tester.ts';

import { noInstanceof } from './no-instanceof.ts';

tester.run('no-instanceof', noInstanceof, {
  valid: ["assert.strictEqual(failure._tag, 'InternalServerError');"],
  invalid: [
    'failure instanceof InternalServerError;',
    'assert.instanceOf(failure, InternalServerError);',
  ].map((code) => ({ code, errors: [{ messageId: 'useGuard' }] })),
});
