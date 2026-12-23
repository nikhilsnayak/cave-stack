import { tester } from '#lib/tester.ts';

import { noPipeImport } from './no-pipe-import.ts';

tester.run('no-pipe-import', noPipeImport, {
  valid: [
    "import { Option } from 'effect';",
    "import { pipe } from 'other';",
    "import { Function } from 'effect';\nFunction.identity(1);",
    'value.pipe(f);',
  ],
  invalid: [
    { code: "import { pipe } from 'effect';", errors: [{ messageId: 'usePipeMethod' }] },
    { code: "import { pipe } from 'effect/Function';", errors: [{ messageId: 'usePipeMethod' }] },
    {
      code: "import { Function } from 'effect';\nFunction.pipe(1, f);",
      errors: [{ messageId: 'usePipeMethod' }],
    },
    {
      code: "import * as EffectFunction from 'effect/Function';\nEffectFunction.pipe(1, f);",
      errors: [{ messageId: 'usePipeMethod' }],
    },
  ],
});
