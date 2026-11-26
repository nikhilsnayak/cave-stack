import * as Cloudflare from '@alchemy.run/cloudflare';
import * as Alchemy from 'alchemy';
import * as State from 'alchemy/State';
import { Effect, Layer } from 'effect';

import Backend from './apps/backend/Backend.ts';
import Web from './apps/web/Web.ts';

export default Alchemy.Stack(
  'CaveStack',
  {
    providers: Cloudflare.providers(),
    state: Layer.unwrap(
      Effect.map(Alchemy.Stage, (stage) =>
        stage === 'development' ? State.localState() : Cloudflare.state(),
      ),
    ),
  },
  Effect.gen(function* () {
    const backend = yield* Backend;
    const web = yield* Web;
    return { webUrl: web.url, backendUrl: backend.url };
  }),
);
