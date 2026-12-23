import { recommended as caveStack } from '@cave-stack/oxlint-plugin/preset';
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
    extends: [caveStack],
    ignorePatterns: ['**/vendor/**', '**/node_modules/**', '**/dist/**'],
    options: { typeAware: true, typeCheck: true, reportUnusedDisableDirectives: 'error' },
  },
  run: {
    cache: true,
  },
});
