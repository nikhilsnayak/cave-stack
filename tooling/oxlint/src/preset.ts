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
    'Views, tests and service layers are long by nature, and a sub-part used by one component stays in its view.',
  'import/max-dependencies':
    'Views and tests import every piece they draw or exercise; the count says nothing about design.',
  'eslint/max-classes-per-file':
    "A domain's `Errors.ts` holds all of its tagged error classes, and services are classes too.",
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
  'effecttsgo/no-static-layer-on-service':
    'A service exposes its layers as statics (`TodoService.layer`), as the Effect UI guides do.',
};

const reasonsForOffOutsideEffect = Object.fromEntries(
  [
    ...Object.keys(effectNative.rules ?? {}),
    'cave-stack/prefer-emptiness-guards',
    'effecttsgo/missing-pipeable-signature',
  ].map((rule) => [rule, "The lint plugin runs inside oxlint and doesn't depend on Effect."]),
);

const platformImports = {
  group: [
    '@alchemy.run/**',
    'alchemy',
    'alchemy/**',
    'cloudflare:*',
    '@cloudflare/**',
    '@cave-stack/infra',
    '@cave-stack/infra/**',
  ],
  message:
    'Only alchemy.run.ts, backend wiring, Cloudflare adapters and the local test D1 import Alchemy, Cloudflare or infra.',
};

interface ImportPattern {
  readonly group: ReadonlyArray<string>;
  readonly message: string;
}

const testingPaths = ['@effect/vitest', 'vite-plus/test', 'vitest'].map((name) => ({
  name,
  importNames: ['expect'],
  message: "Test with `@effect/vitest`'s `it.effect` and `assert`.",
}));

const workspaceImports = {
  group: ['@cave-stack/**'],
  message: 'Contracts imports no workspace package.',
};

const moduleImports = {
  group: ['#modules/**', '@cave-stack/*/modules/**'],
  message: '`lib/` never imports a module.',
};

const adapterImports = {
  group: ['#lib/**/Cloudflare*.ts', './Cloudflare*.ts'],
  message: 'Only wiring imports a Cloudflare adapter.',
};

const backendImports = {
  group: ['@cave-stack/backend', '@cave-stack/backend/**'],
  message: 'Only alchemy.run.ts imports the backend.',
};

const webImports = {
  group: ['@cave-stack/web', '@cave-stack/web/**'],
  message: "Only web's own modules import `@cave-stack/web/Routes`.",
};

const localD1Imports = {
  group: ['#lib/db/LocalD1.ts', './LocalD1.ts'],
  message: 'Only backend tests import the local D1.',
};

const importBans = {
  platform: platformImports,
  backend: backendImports,
  web: webImports,
  adapters: adapterImports,
  localD1: localD1Imports,
};

const restrictImports = (
  lifted: ReadonlyArray<keyof typeof importBans>,
  ...scoped: Array<ImportPattern>
): ['error', { readonly paths: typeof testingPaths; readonly patterns: Array<ImportPattern> }] => [
  'error',
  {
    paths: testingPaths,
    patterns: [
      ...Object.entries(importBans).flatMap(([ban, pattern]) =>
        lifted.some((name) => name === ban) ? [] : [pattern],
      ),
      ...scoped,
    ],
  },
];

const off = (reasons: Record<string, string>) =>
  Object.fromEntries(Object.keys(reasons).map((rule) => [rule, 'off'] as const));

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
    'eslint/func-style': ['error', 'expression'],
    'eslint/max-params': 'error',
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
    ],
    'eslint/no-restricted-imports': restrictImports([]),
    'eslint/no-use-before-define': 'error',
    'import/no-relative-parent-imports': 'error',
    'import/no-unassigned-import': ['error', { allow: ['**/*.css'] }],
    'oxc/no-async-await': 'error',
    'unicorn/no-abusive-eslint-disable': 'error',
    'typescript/dot-notation': 'error',
    'typescript/array-type': ['error', { default: 'generic' }],
    'typescript/no-import-type-side-effects': 'error',
    'unicorn/filename-case': [
      'error',
      { case: 'pascalCase', ignore: [String.raw`^(?:vite\.config|alchemy\.run)\.ts$`] },
    ],
    'vite-plus/prefer-vite-plus-imports': 'error',
    ...off(reasonsForOff),
  },
  overrides: [
    {
      files: ['packages/contracts/**'],
      rules: { 'eslint/no-restricted-imports': restrictImports([], workspaceImports) },
    },
    {
      files: ['apps/web/**'],
      rules: { 'eslint/no-restricted-imports': restrictImports(['web']) },
    },
    {
      files: ['**/src/lib/**'],
      rules: { 'eslint/no-restricted-imports': restrictImports([], moduleImports) },
    },
    {
      files: ['packages/contracts/src/lib/**'],
      rules: {
        'eslint/no-restricted-imports': restrictImports([], workspaceImports, moduleImports),
      },
    },
    {
      files: ['apps/backend/src/lib/**/Cloudflare*.ts', 'apps/backend/src/lib/db/LocalD1.ts'],
      rules: { 'eslint/no-restricted-imports': restrictImports(['platform'], moduleImports) },
    },
    {
      files: ['apps/backend/Backend.ts', 'apps/backend/src/AppLayer.ts', 'packages/infra/**'],
      rules: { 'eslint/no-restricted-imports': restrictImports(['platform', 'adapters']) },
    },
    {
      files: ['apps/backend/**/*.test.ts'],
      rules: { 'eslint/no-restricted-imports': restrictImports(['localD1']) },
    },
    {
      files: ['apps/backend/src/lib/**/*.test.ts'],
      rules: { 'eslint/no-restricted-imports': restrictImports(['localD1'], moduleImports) },
    },
    {
      files: ['alchemy.run.ts'],
      rules: { 'eslint/no-restricted-imports': restrictImports(['platform', 'backend']) },
    },
    {
      files: ['tooling/**', 'scripts/**'],
      rules: { 'unicorn/filename-case': ['error', { case: 'kebabCase' }] },
    },
    {
      files: ['tooling/**'],
      rules: { ...off(reasonsForOffOutsideEffect), 'unicorn/explicit-length-check': 'error' },
    },
  ],
};
