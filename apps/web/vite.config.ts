import { DevToolsVite } from '@effect/ui-devtools/node';
import stylex from '@stylexjs/unplugin';
import { defineConfig } from 'vite-plus';

export default defineConfig({
  plugins: [
    stylex.vite({ runtimeInjection: false }),
    DevToolsVite.plugin({ overlay: { position: 'BottomRight' } }),
  ],
});
