import { recommended } from '@effect/tsgo/oxlint-presets';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  staged: {
    '*': 'vp check --deny-warnings --fix',
  },
  fmt: {
    ignorePatterns: ['**/vendor/**'],
    singleQuote: true,
    sortImports: true,
    sortPackageJson: true,
  },
  lint: {
    extends: [recommended],
    jsPlugins: [
      { name: 'cave-stack', specifier: '@cave-stack/oxlint-plugin' },
      { name: 'vite-plus', specifier: 'vite-plus/oxlint-plugin' },
    ],
    ignorePatterns: ['**/vendor/**', '**/node_modules/**', '**/dist/**'],
    plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'import', 'promise', 'node', 'vitest'],
    categories: {
      correctness: 'error',
    },
    rules: {
      curly: 'error',
      'import/no-duplicates': 'error',
      'cave-stack/no-nested-function-declaration': 'error',
      'cave-stack/no-inline-yield': 'error',
      'vite-plus/prefer-vite-plus-imports': 'error',
      'effecttsgo/unstable-api-usage': 'off',
      'effecttsgo/experimental-api-usage': 'off',
    },

    options: { typeAware: true, typeCheck: true },
  },
  run: {
    cache: true,
  },
});
