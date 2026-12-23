import { tester } from '#lib/tester.ts';

import { separateUpdateHandlers } from './separate-update-handlers.ts';

tester.run('separate-update-handlers', separateUpdateHandlers, {
  valid: [
    'x({ update: {\n  A: () => 1,\n\n  B: () => 2,\n} });',
    'x({ other: {\n  A: () => 1,\n  B: () => 2,\n} });',
  ],
  invalid: [
    {
      code: 'x({ update: {\n  A: () => 1,\n  B: () => 2,\n} });',
      output: 'x({ update: {\n  A: () => 1,\n\n  B: () => 2,\n} });',
      errors: [{ messageId: 'separate' }],
    },
  ],
});
