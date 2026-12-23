import { tester } from '#lib/tester.ts';

import { preferNullModel } from './prefer-null-model.ts';

tester.run('prefer-null-model', preferNullModel, {
  valid: ['x({ model: Schema.Null })', 'x({ model: Schema.Struct({ a: Schema.String }) })'],
  invalid: [{ code: 'x({ model: Schema.Struct({}) })', errors: [{ messageId: 'useNull' }] }],
});
