import { tester } from '#lib/tester.ts';

import { preferAndForOptionalChildren } from './prefer-and-for-optional-children.ts';

tester.run('prefer-and-for-optional-children', preferAndForOptionalChildren, {
  valid: [
    'h.div.children(ok && h.p())',
    'h.div.children(ok ? h.p() : h.span())',
    'const x = ok ? 1 : null;',
  ],
  invalid: [
    { code: 'h.div.children(ok ? h.p() : null)', errors: [{ messageId: 'useAnd' }] },
    { code: 'x({ view: (h) => (ok ? null : h.p()) })', errors: [{ messageId: 'useNotAnd' }] },
  ],
});
