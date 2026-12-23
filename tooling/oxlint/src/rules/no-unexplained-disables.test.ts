import { tester } from '#lib/tester.ts';

import { noUnexplainedDisables } from './no-unexplained-disables.ts';

tester.run('no-unexplained-disables', noUnexplainedDisables, {
  valid: [
    '// oxlint-disable-next-line no-debugger -- the entry point\ndebugger;',
    '/* oxlint-disable no-debugger -- the whole script */\ndebugger;',
    'debugger; // eslint-disable-line no-debugger -- a quirk',
    '// oxlint-enable no-debugger',
    '// a plain comment -- with dashes',
    '// see oxlint-disable-next-line in the docs',
    '/** oxlint-disable-next-line no-debugger */\ndebugger;',
  ],
  invalid: [
    {
      code: '// oxlint-disable-next-line no-debugger --reason\ndebugger;',
      errors: [{ messageId: 'giveReason' }],
    },
    {
      code: '// oxlint-disable-next-line no-debugger\ndebugger;',
      errors: [{ messageId: 'giveReason' }],
    },
    { code: '/* eslint-disable no-debugger */\ndebugger;', errors: [{ messageId: 'giveReason' }] },
    {
      code: 'debugger; // oxlint-disable-line no-debugger --',
      errors: [{ messageId: 'giveReason' }],
    },
  ],
});
