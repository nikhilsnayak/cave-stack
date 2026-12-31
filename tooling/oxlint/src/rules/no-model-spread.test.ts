import { tester } from '#lib/tester.ts';

import { noModelSpread } from './no-model-spread.ts';

const errors = [{ messageId: 'evolve' }];

tester.run('no-model-spread', noModelSpread, {
  valid: [
    '$.evolve({ form: () => form });',
    'const props = { ...shared, size };',
    'const props = { ...$.props, size };',
  ],
  invalid: [
    { code: '$.set({ ...$.model, form });', errors },
    { code: 'const saved = ({ model }) => ({ ...model, form });', errors },
  ],
});
