import * as Cloudflare from '@alchemy.run/cloudflare';
import { Effect } from 'effect';
import { HttpRouter } from 'effect/http';

import { AppLayer } from '#internal/AppLayer.ts';

export const compatibility = { date: '2026-10-26', flags: ['new_module_registry'] };

export default class Backend extends Cloudflare.Worker<Backend>()(
  'Backend',
  { main: import.meta.url, compatibility, dev: { port: 1337, strictPort: true } },
  Effect.gen(function* () {
    const fetch = yield* HttpRouter.toHttpEffect(AppLayer);
    return { fetch };
  }),
) {}
