import * as Cloudflare from '@alchemy.run/cloudflare';
import { Config, Effect, Logger } from 'effect';
import { HttpRouter } from 'effect/http';

import { AppLayer } from '#internal/AppLayer.ts';

export const compatibility = { date: '2026-10-26', flags: ['new_module_registry'] };

const LogFormat = Config.Literals(['json', 'pretty'], 'LOG_FORMAT').pipe(
  Config.withDefault('json'),
);

export default class Backend extends Cloudflare.Worker<Backend>()(
  'Backend',
  { main: import.meta.url, compatibility, dev: { port: 1337, strictPort: true } },
  Effect.gen(function* () {
    const logFormat = yield* LogFormat;
    const loggers = new Set([logFormat === 'pretty' ? Logger.consolePretty() : Logger.consoleJson]);
    const fetch = yield* HttpRouter.toHttpEffect(AppLayer);
    return { fetch: fetch.pipe(Effect.provideService(Logger.CurrentLoggers, loggers)) };
  }).pipe(Effect.provide(Cloudflare.Telemetry())),
) {}
