/// <reference types="node" />

import * as Cloudflare from '@alchemy.run/cloudflare';
import Backend from '@cave-stack/backend/Backend';
import * as Output from 'alchemy/Output';
import { Effect } from 'effect';

export default class Web extends Cloudflare.Website.Vite<Web>()(
  'Web',
  Effect.gen(function* () {
    const backend = yield* Backend;
    return {
      env: {
        VITE_BACKEND_URL: backend.url.pipe(
          Output.map((url) => {
            if (!url) {
              throw new Error('The backend requires a public URL.');
            }
            return url;
          }),
        ),
      },
      rootDir: import.meta.dirname,
      dev: { port: 5173, strictPort: true },
      assets: { notFoundHandling: 'single-page-application' },
    };
  }),
) {}
