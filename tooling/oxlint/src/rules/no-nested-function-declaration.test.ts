import { tester } from '#lib/tester.ts';

import { noNestedFunctionDeclaration } from './no-nested-function-declaration.ts';

tester.run('no-nested-function-declaration', noNestedFunctionDeclaration, {
  valid: [
    'function outer() { const inner = () => 1; }',
    'function outer() { function* generator() {} }',
  ],
  invalid: [
    {
      code: 'function outer() { function inner() {} }',
      errors: [{ messageId: 'useArrow' }],
    },
    {
      code: 'const outer = () => { function inner() {} };',
      errors: [{ messageId: 'useArrow' }],
    },
  ],
});
