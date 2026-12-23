import { tester } from '#lib/tester.ts';

import { separateYieldsFromTheReturn } from './separate-yields-from-the-return.ts';

tester.run('separate-yields-from-the-return', separateYieldsFromTheReturn, {
  valid: [
    'function* f() {\n  const a = yield* x;\n\n  return a;\n}',
    'function* f() {\n  const a = 1;\n  return a;\n}',
    'function* f() {\n  return yield* x;\n}',
  ],
  invalid: [
    {
      code: 'function* f() {\n  const a = yield* x;\n  return a;\n}',
      output: 'function* f() {\n  const a = yield* x;\n\n  return a;\n}',
      errors: [{ messageId: 'separate' }],
    },
    {
      code: 'function* f() {\n  yield* x;\n  return 1;\n}',
      output: 'function* f() {\n  yield* x;\n\n  return 1;\n}',
      errors: [{ messageId: 'separate' }],
    },
  ],
});
