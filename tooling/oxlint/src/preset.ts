import {
  effectNative,
  recommended as effect,
  style as effectStyle,
} from '@effect/tsgo/oxlint-presets';
import type { OxlintConfig } from 'vite-plus/lint';

import plugin from './index.ts';

const reasonsForOff = {
  'eslint/no-redeclare':
    'A schema and its type share a name, such as `const Todo` and `type Todo`.',
  'eslint/no-underscore-dangle': "`_tag` is Effect's discriminator.",
  'typescript/prefer-readonly-parameter-types':
    "Effect's own types aren't deeply readonly, so every parameter that takes one fails.",
  'eslint/max-lines-per-function':
    'Views, tests and service layers are long by nature, and markup used by one component is written inline.',
  'import/max-dependencies':
    'Views and tests import every piece they draw or exercise; the count says nothing about design.',
  'eslint/max-classes-per-file':
    "A domain's `errors.ts` holds all of its tagged error classes, and services are classes too.",
  'unicorn/no-useless-undefined': 'Effect APIs take `undefined` as the value of a void result.',
  'effecttsgo/yield-in-call-argument':
    'Covered by `cave-stack/no-inline-yield`, which checks every position.',
  'effecttsgo/instance-of-schema': 'Covered by `cave-stack/no-instanceof`.',
  'unicorn/no-instanceof-builtins': 'Covered by `cave-stack/no-instanceof`.',
  'unicorn/no-instanceof-array': 'Covered by `cave-stack/no-instanceof`.',
  'unicorn/explicit-length-check':
    'Its fix writes `.length === 0`, which `cave-stack/prefer-emptiness-guards` forbids.',
  'unicorn/no-negated-condition': 'Covered by `eslint/no-negated-condition`.',
  'typescript/strict-boolean-expressions':
    'Covered by `effecttsgo/strict-boolean-expressions`, which also rejects numbers.',
  'effecttsgo/unstable-api-usage':
    'Effect UI, Effect CLI and Effect RPC are unstable modules that this template is built on.',
  'effecttsgo/experimental-api-usage': 'Same as above, for the experimental modules among them.',
  'effecttsgo/missing-pipeable-signature':
    'App functions take a value and its context and are called directly, so a pipeable overload of each is an API nobody uses.',
  'effecttsgo/no-static-layer-on-service':
    'A service exposes its layers as statics (`TodoService.layer`), as the Effect UI guides do.',
};

const reasonsForOffOutsideEffect = Object.fromEntries(
  [...Object.keys(effectNative.rules ?? {}), 'cave-stack/prefer-emptiness-guards'].map((rule) => [
    rule,
    "The lint plugin runs inside oxlint and doesn't depend on Effect.",
  ]),
);

const reasonsForOffInTests = {
  'cave-stack/no-names-in-sql': 'A test states the stored row it expects.',
  'cave-stack/no-typed-path': 'A test states the address it expects.',
};

const reasonsForOffInBackend = {
  'cave-stack/no-raw-color': "The backend draws only emails, which can't read the site's theme.",
  'cave-stack/no-raw-spacing': "The backend draws only emails, which can't read the site's theme.",
};

function off(reasons: Record<string, string>) {
  return Object.fromEntries(Object.keys(reasons).map((rule) => [rule, 'off'] as const));
}

export const recommended: OxlintConfig = {
  extends: [effect, effectNative, effectStyle],
  plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'import', 'promise', 'node', 'vitest'],
  jsPlugins: [
    { name: 'cave-stack', specifier: '@cave-stack/oxlint-plugin' },
    { name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' },
  ],
  categories: {
    correctness: 'error',
    suspicious: 'error',
    perf: 'error',
    pedantic: 'error',
  },
  rules: {
    ...Object.fromEntries(Object.keys(plugin.rules).map((name) => [`cave-stack/${name}`, 'error'])),
    'eslint/curly': 'error',
    'eslint/max-lines': ['error', { max: 500 }],
    'eslint/max-params': ['error', { max: 2 }],
    'eslint/no-duplicate-imports': 'error',
    'eslint/no-magic-numbers': ['error', { ignore: [-1, 0, 1], ignoreArrayIndexes: true }],
    'eslint/no-nested-ternary': 'error',
    'eslint/no-restricted-properties': [
      'error',
      {
        object: 'crypto',
        property: 'getRandomValues',
        message: "Generate secure random values with Effect's `SecureRandom`.",
      },
      {
        property: 'use',
        allowObjects: ['HttpRouter'],
        message: 'Get the service with `yield*`.',
      },
      { property: 'useSync', message: 'Get the service with `yield*`.' },
      {
        object: 'Function',
        property: 'pipe',
        message: 'Call `.pipe(...)` on the value instead of `Function.pipe`.',
      },
      ...['vi', 'vitest'].flatMap((object) =>
        ['mock', 'unmock', 'hoisted'].map((property) => ({
          object,
          property,
          message:
            'It works only when imported from `vitest`. Replace a module with `vi.doMock`, then load what uses it with `await import(...)`.',
        })),
      ),
    ],
    'eslint/no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            regex: '^@effect/vitest$',
            importNames: ['expect'],
            message: "Test with `@effect/vitest`'s `it.effect` and `assert`.",
          },
          {
            regex: '^(?:vitest|vite-plus/test)(?:/|$)',
            message: 'Import from `@effect/vitest`, which also exports `vi` and `inject`.',
          },
          {
            regex: '^effect(?:/Function)?$',
            importNames: ['pipe'],
            message: 'Call `.pipe(...)` on the value instead of importing `pipe`.',
          },
        ],
      },
    ],
    'eslint/no-use-before-define': 'error',
    'import/no-relative-parent-imports': 'error',
    'import/no-unassigned-import': ['error', { allow: ['**/*.css'] }],
    'oxc/no-async-await': 'error',
    'unicorn/no-abusive-eslint-disable': 'error',
    'typescript/dot-notation': 'error',
    'typescript/array-type': ['error', { default: 'generic' }],
    'typescript/no-explicit-any': 'error',
    'typescript/no-import-type-side-effects': 'error',
    'unicorn/filename-case': ['error', { case: 'kebabCase' }],
    'vitest/expect-expect': [
      'error',
      {
        additionalTestBlockFunctions: ['it.effect', 'it.live'],
        assertFunctionNames: ['assert*', '**.expect*', '**.emitted'],
      },
    ],
    'vite-plus/prefer-vite-plus-imports': 'error',
    ...off(reasonsForOff),
  },
  overrides: [
    { files: ['apps/backend/**'], rules: off(reasonsForOffInBackend) },
    { files: ['**/*.test.ts', '**/*fixtures.ts'], rules: off(reasonsForOffInTests) },
    {
      files: ['tooling/**'],
      rules: { ...off(reasonsForOffOutsideEffect), 'unicorn/explicit-length-check': 'error' },
    },
  ],
};
