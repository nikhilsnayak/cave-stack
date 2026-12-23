import { tester } from '#lib/tester.ts';

import { nameSchemaLiteralsInPascalCase } from './name-schema-literals-in-pascal-case.ts';

tester.run('name-schema-literals-in-pascal-case', nameSchemaLiteralsInPascalCase, {
  valid: [
    "Schema.Literals(['Open', 'Done']);",
    "Schema.Literal('Idle');",
    "Config.Literals(['json', 'pretty'], 'LOG_FORMAT');",
    'Schema.Literal(1);',
  ],
  invalid: [
    { code: "Schema.Literals(['open', 'Done']);", errors: [{ messageId: 'pascalCase' }] },
    { code: "Schema.Literal('in-progress');", errors: [{ messageId: 'pascalCase' }] },
  ],
});
