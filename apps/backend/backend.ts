import * as Cloudflare from '@alchemy.run/cloudflare';
import { compatibility } from '@cave-stack/infra/compatibility';
import { Config, Effect, Logger } from 'effect';
import { HttpRouter } from 'effect/http';

import { AppLayer } from './src/app-layer.ts';

const LogFormat = Config.Literals(['json', 'pretty'], 'LOG_FORMAT').pipe(
  Config.withDefault('json'),
);

export default class Backend extends Cloudflare.Worker<Backend>()(
  'Backend',
  { main: import.meta.url, compatibility, workersDev: false },
  Effect.gen(function* () {
    const logFormat = yield* LogFormat;
    const loggers = new Set([logFormat === 'pretty' ? Logger.consolePretty() : Logger.consoleJson]);
    const fetch = yield* HttpRouter.toHttpEffect(AppLayer);

    return { fetch: fetch.pipe(Effect.provideService(Logger.CurrentLoggers, loggers)) };
    // oxlint-disable-next-line effecttsgo/strict-effect-provide -- the backend's entry point
  }).pipe(Effect.provide(Cloudflare.Telemetry())),
) {}
