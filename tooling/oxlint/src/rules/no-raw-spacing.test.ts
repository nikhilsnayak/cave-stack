import { tester } from '#lib/tester.ts';

import { noRawSpacing } from './no-raw-spacing.ts';

tester.run('no-raw-spacing', noRawSpacing, {
  valid: [
    "stylex.create({ a: { margin: '0 auto', padding: '0px', gap: '0rem' } });",
    'stylex.create({ a: { gap: `calc(2*${space[2]})` } });',
    "stylex.create({ a: { marginBlock: '1px 0', paddingInline: 0 } });",
    "stylex.create({ a: { marginBlockStart: 'calc(-1 * 1px)' } });",
    'stylex.create({ a: { gap: `calc(${space[4]} - 2px)` } });',
    "stylex.create({ a: { marginBlockStart: 'calc((1.5rem - 0.375rem) / 2)' } });",
    'stylex.create({ a: { paddingBlockEnd: `max(${space[3]}, env(safe-area-inset-bottom))` } });',
    'stylex.create({ a: { paddingInline: `min(${space[6]}, 5vw)` } });',
    'stylex.create({ a: { gap: `max(0px, calc((1.5rem - 1rem) / 2), ${space[2]})` } });',
    'stylex.create({ a: { paddingBlock: `${space[8]} ${space[12]}` } });',
    "stylex.create({ gap: { width: '2rem', height: 8 } });",
    "stylex.create({ a: { gap: space[4], margin: 0, marginInline: 'auto', padding: null } });",
    'stylex.create({ a: { marginBlock: `calc(-1 * ${space[2]})` } });',
    "stylex.create({ a: { gap: { default: space[4], '@media (min-width: 40rem)': space[6] } } });",
    "stylex.create({ a: { width: '2rem', scrollMarginBlockStart: '2rem' } });",
  ],
  invalid: [
    { code: "const shared = { gap: '10px' };", errors: [{ messageId: 'useSpace' }] },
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
      "padding: '0.5vw'",
      "padding: '0.5%'",
      "padding: 'calc(24px)'",
      "padding: 'calc(24px + 0px)'",
      "padding: 'calc(1 * 24px)'",
      "padding: 'calc((24px) / 2)'",
      "gap: 'max(calc(24px), 5vw)'",
      "marginRight: '1rem'",
      "marginBottom: '1rem'",
      "paddingLeft: '1rem'",
      "paddingBlock: '10vh'",
      "gap: 'min(1.75rem, 5vw)'",
      'paddingBlock: `clamp(${space[4]}, max(10px, 5vw), 40vw)`',
      'paddingInline: `calc(64px + ${space[3]}) 2.5rem`',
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
