import { defineConfig } from 'vite-plus';

export default defineConfig({
  test: { isolate: false, maxWorkers: 2, globalSetup: 'src/lib/db/local-d1-setup.ts' },
});
