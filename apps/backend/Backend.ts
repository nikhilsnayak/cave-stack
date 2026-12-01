import * as Cloudflare from '@alchemy.run/cloudflare';
import { Effect, Layer } from 'effect';
import { HttpRouter } from 'effect/http';

import { D1DbLayer } from '#db';
import { RpcLayer } from '#internal/Rpc.ts';

export const compatibility = { date: '2026-10-26', flags: ['new_module_registry'] };

export default class Backend extends Cloudflare.Worker<Backend>()(
  'Backend',
  { main: import.meta.url, compatibility, dev: { port: 1337, strictPort: true } },
  Effect.gen(function* () {
    const fetch = yield* HttpRouter.toHttpEffect(RpcLayer.pipe(Layer.provide(D1DbLayer)));
    return { fetch };
  }),
) {}
