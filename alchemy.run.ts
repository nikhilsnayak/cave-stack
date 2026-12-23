import * as Cloudflare from '@alchemy.run/cloudflare';
import Backend from '@cave-stack/backend/Backend';
import { rpcPath } from '@cave-stack/contracts/AppRpcs';
import { compatibility } from '@cave-stack/infra/Compatibility';
import * as Alchemy from 'alchemy';
import * as State from 'alchemy/State';
import { Effect, Layer } from 'effect';

class Web extends Cloudflare.Website.EffectUI<Web>()('Web', {
  rootDir: `${import.meta.dirname}/apps/web`,
  main: `${import.meta.dirname}/packages/infra/src/RpcForwarder.ts`,
  compatibility,
  env: { BACKEND: Backend },
  assets: { runWorkerFirst: [rpcPath, `${rpcPath}/*`] },
  observability: {
    enabled: true,
    logs: { enabled: true, invocationLogs: true },
    traces: { enabled: true },
  },
  dev: { port: 5173, strictPort: true },
}) {}

type WebEnv = Cloudflare.InferEnv<typeof Web>;

declare global {
  namespace Cloudflare {
    interface Env extends WebEnv {}
  }
}

export default Alchemy.Stack(
  'CaveStack',
  {
    providers: Cloudflare.providers(),
    state: Alchemy.Stage.pipe(
      Effect.map((stage) => (stage === 'development' ? State.localState() : Cloudflare.state())),
      Layer.unwrap,
    ),
  },
  Effect.gen(function* () {
    yield* Backend;
    const web = yield* Web;

    return { url: web.url };
  }),
);
