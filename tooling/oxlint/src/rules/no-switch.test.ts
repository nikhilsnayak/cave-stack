import { tester } from '#lib/tester.ts';

import { noSwitch } from './no-switch.ts';

tester.run('no-switch', noSwitch, {
  valid: ["Match.value(x).pipe(Match.tag('A', () => 1), Match.exhaustive);"],
  invalid: [
    {
      code: 'switch (x) { case 1: break; }',
      errors: [{ messageId: 'useMatch' }],
    },
  ],
});
