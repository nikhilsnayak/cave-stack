import { tester } from '#lib/tester.ts';

import { preferEmptinessGuards } from './prefer-emptiness-guards.ts';

tester.run('prefer-emptiness-guards', preferEmptinessGuards, {
  valid: [
    'Array.isReadonlyArrayEmpty(xs);',
    'xs.length === 2;',
    'xs.length > 1;',
    'n === 0;',
    '0 > xs.length;',
  ],
  invalid: [
    'xs.length === 0;',
    '0 !== xs.length;',
    'xs.length > 0;',
    '0 < xs.length;',
    'xs.length >= 1;',
    'xs.length < 1;',
    '!xs.length;',
    '1 > xs.length;',
    '1 <= xs.length;',
    'xs?.length === 0;',
  ].map((code) => ({ code, errors: [{ messageId: 'useEmptinessGuard' }] })),
});
