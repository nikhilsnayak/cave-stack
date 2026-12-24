import { DevToolsVite } from '@effect/ui-devtools/node';
import stylex from '@stylexjs/unplugin/vite';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  plugins: [
    stylex({ runtimeInjection: false }),
    DevToolsVite.plugin({
      dispatch: true,
      overlay: { position: 'BottomRight', webMcp: { dispatch: true } },
      workbench: {
        cases: '/src/**/*.cases.ts',
        setup: ['/src/Global.css', '/src/lib/theme/Page.ts'],
      },
    }),
  ],
  test: { isolate: false },
});
