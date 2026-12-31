import { tester } from '#lib/tester.ts';

import { noRawColor } from './no-raw-color.ts';

const errors = [{ messageId: 'useToken' }];
const languageOptions = { parserOptions: { lang: 'ts' } } as const;

tester.run('no-raw-color', noRawColor, {
  valid: [
    'stylex.createTheme(colors, { shadow: "0 1px 2px #0003" });',
    'stylex.defineConsts({ shadow: "0 1px 2px #0003" });',
    'stylex.create({ root: { color: colors.ink, backgroundColor: "transparent" } });',
    'stylex.create({ root: { backgroundColor: `color-mix(in oklab, ${colors.ink} 8%, transparent)` } });',
    'stylex.create({ root: { backgroundImage: "url(/black-tee.png)", borderColor: "currentColor" } });',
    'stylex.create({ root: { fill: "url(#fade)", borderRadius: 4 } });',
    'stylex.defineVars({ ink: "oklch(20% 0 0)", shadow: "0 1px 2px #0003" });',
    'const product = { colorName: "Black" };',
  ],
  invalid: [
    { code: 'const ring = { outlineColor: "#fff" };', errors },
    { code: 'h.path.attrs({ fill: "#fff" });', errors },
    { code: 'h.path.attrs({ stroke: isOn ? "white" : "none" });', errors },
    { code: 'stylex.keyframes({ from: { color: "black" } });', errors },
    { code: 'stylex.create({ root: { listStyleImage: "linear-gradient(#fff, #000)" } });', errors },
    { code: 'h.path.attr("fill", "white");', errors },
    {
      code: 'stylex.create({ root: { color: "#fff" as const } });',
      languageOptions,
      errors,
    },
    {
      code: 'stylex.create({ root: { color: "#fff" satisfies string } });',
      languageOptions,
      errors,
    },
    { code: 'stylex.create({ root: { color: chosen ?? "#fff" } });', errors },
    {
      code: 'stylex.create({ root: { maskImage: "linear-gradient(black, transparent)" } });',
      errors,
    },
    { code: 'stylex.create({ root: { mask: "linear-gradient(black, transparent)" } });', errors },
    { code: 'stylex.create({ background: { color: "#fff" } });', errors },
    ...[
      '#fff',
      'rgb(0 0 0)',
      'rgba(0, 0, 0, 0.2)',
      'hsl(0 0% 0%)',
      'hsla(0, 0%, 0%, 1)',
      'hwb(0 0% 0%)',
      'lab(0 0 0)',
      'lch(0 0 0)',
      'oklab(0 0 0)',
      'color(srgb 0 0 0)',
      'black',
      'white',
      'gray',
      'grey',
      'red',
      'orange',
      'yellow',
      'green',
      'blue',
      'purple',
      'pink',
      'brown',
    ].map((value) => ({ code: `stylex.create({ root: { color: "${value}" } });`, errors })),
    ...[
      'boxShadow',
      'filter',
      'backdropFilter',
      'background',
      'backgroundImage',
      'border',
      'borderBlockEnd',
      'outline',
      'fill',
      'stroke',
      'textDecoration',
      'columnRule',
    ].map((property) => ({
      code: `stylex.create({ root: { ${property}: "1px solid #fff" } });`,
      errors,
    })),
    { code: 'stylex.create({ root: { border: "1px solid black" } });', errors },
    { code: 'stylex.keyframes({ from: { color: "#fff" } });', errors },
    { code: 'stylex.create({ root: { color: "oklch(20% 0 0)" } });', errors },
    {
      code: 'stylex.create({ root: { backgroundColor: { default: null, ":hover": "#fff" } } });',
      errors,
    },
    { code: 'stylex.create({ root: { boxShadow: "0 1px 2px rgba(0, 0, 0, 0.2)" } });', errors },
  ],
});
