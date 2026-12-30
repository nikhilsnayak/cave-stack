import { tester } from '#lib/tester.ts';

import { noRawSpacing } from './no-raw-spacing.ts';

tester.run('no-raw-spacing', noRawSpacing, {
  valid: [
    "stylex.create({ gap: { width: '2rem', height: 8 } });",
    "stylex.create({ a: { gap: space[4], margin: 0, marginInline: 'auto', padding: null } });",
    'stylex.create({ a: { marginBlock: `calc(-1 * ${space[2]})` } });',
    "stylex.create({ a: { gap: { default: space[4], '@media (min-width: 40rem)': space[6] } } });",
    "stylex.create({ a: { width: '2rem', scrollMarginBlockStart: '2rem' } });",
    "const email = { padding: '2rem' };",
  ],
  invalid: [
    {
      code: "stylex.create({ root: (wide) => ({ padding: wide ? '1rem' : '2rem' }) });",
      errors: [{ messageId: 'useSpace' }, { messageId: 'useSpace' }],
    },
    {
      code: "stylex.keyframes({ from: { marginTop: '1rem' } });",
      errors: [{ messageId: 'useSpace' }],
    },
    ...[
      "margin: '1rem'",
      'paddingInlineEnd: 8',
      'marginTop: -8',
      "rowGap: '5%'",
      "columnGap: '1rem'",
      "gap: '1rem'",
      'padding: `${space[4]} 1rem`',
    ].map((style) => ({
      code: `stylex.create({ a: { ${style} } });`,
      errors: [{ messageId: 'useSpace' }],
    })),
    {
      code: "stylex.create({ a: { '::after': { gap: { default: '1rem', [WIDE]: '2rem' } } } });",
      errors: [{ messageId: 'useSpace' }, { messageId: 'useSpace' }],
    },
  ],
});
