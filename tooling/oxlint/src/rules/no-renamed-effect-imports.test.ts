import { tester } from '#lib/tester.ts';

import { noRenamedEffectImports } from './no-renamed-effect-imports.ts';

tester.run('no-renamed-effect-imports', noRenamedEffectImports, {
  valid: [
    "import { Array } from 'effect';",
    "import { Command } from 'effect/ui';",
    "import { Array as A } from 'other';",
  ],
  invalid: [
    "import { Array as Arr } from 'effect';",
    "import { Effect as E } from 'effect';",
    "import { Command as UiCommand } from 'effect/ui';",
  ].map((code) => ({ code, errors: [{ messageId: 'keepName' }] })),
});
