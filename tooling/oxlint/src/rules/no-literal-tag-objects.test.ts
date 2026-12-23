import { tester } from '#lib/tester.ts';

import { noLiteralTagObjects } from './no-literal-tag-objects.ts';

tester.run('no-literal-tag-objects', noLiteralTagObjects, {
  valid: [
    'TodoFormModel.Idle({ form });',
    "x._tag === 'A';",
    "Predicate.isTagged(x, 'A');",
    'const { _tag } = x;',
  ],
  invalid: ["const a = { _tag: 'A' };", "f({ '_tag': 'A', value: 1 });"].map((code) => ({
    code,
    errors: [{ messageId: 'useConstructor' }],
  })),
});
