import { tester } from '#lib/tester.ts';

import { noTopLevelArrowFunction } from './no-top-level-arrow-function.ts';

const errors = [{ messageId: 'useDeclaration' }];

tester.run('no-top-level-arrow-function', noTopLevelArrowFunction, {
  valid: [
    'function outer() { const inner = () => 1; }',
    'const label = Match.type().pipe(Match.exhaustive);',
    'const program = Effect.fn(function* () {});',
    'let handler = () => 1; handler = () => 2;',
    { filename: 'typed.ts', code: 'const typed: Handler = () => 1;' },
  ],
  invalid: [
    {
      code: "const isOpen = (state) => state === 'Open';",
      output: "function isOpen(state) { return state === 'Open'; }",
      errors,
    },
    {
      code: 'export const point = (x) => ({ x });',
      output: 'export function point(x) { return { x }; }',
      errors,
    },
    {
      filename: 'load.ts',
      code: "export const load = async <A>(run: (id: string) => Promise<A>) => { return run('1'); };",
      output: "export async function load<A>(run: (id: string) => Promise<A>) { return run('1'); }",
      errors,
    },
    { code: 'const first = () => 1, second = 2;', output: null, errors },
    {
      code: 'const double = x => x * 2;',
      output: 'function double(x) { return x * 2; }',
      errors,
    },
    { code: 'const before = /* why */ () => 1;', output: null, errors },
    { code: 'const between = () => /* why */ 1;', output: null, errors },
    { code: 'const after = () => (1 /* why */);', output: null, errors },
  ],
});
