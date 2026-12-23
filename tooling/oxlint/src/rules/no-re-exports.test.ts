import { tester } from '#lib/tester.ts';

import { noReExports } from './no-re-exports.ts';

tester.run('no-re-exports', noReExports, {
  valid: [
    'export const a = 1;',
    'const a = 1;\nexport { a };',
    'export default {};',
    "import { b } from './B.ts';\nexport const a = b;",
  ],
  invalid: [
    "export * from './Fixtures.ts';",
    "export { Todos } from './Queries.ts';",
    "import { Todo } from './Schemas.ts';\nexport { Todo };",
    "import plugin from './index.ts';\nexport default plugin;",
  ].map((code) => ({ code, errors: [{ messageId: 'importDirectly' }] })),
});
