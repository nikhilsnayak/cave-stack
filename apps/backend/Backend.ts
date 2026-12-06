import * as Cloudflare from '@alchemy.run/cloudflare';
import { Config, Effect, Layer, Logger, Option } from 'effect';
import { HttpRouter } from 'effect/http';

import { WebOrigin } from '#lib/http/WebOrigin.ts';

import { AppLayer } from './src/AppLayer.ts';

export const compatibility = { date: '2026-10-26', flags: ['new_module_registry'] };

const LogFormat = Config.Literals(['json', 'pretty'], 'LOG_FORMAT').pipe(
  Config.withDefault('json'),
);

const WebOriginUrl = Config.option(Config.URL('WEB_ORIGIN'));

export default class Backend extends Cloudflare.Worker<Backend>()(
  'Backend',
  { main: import.meta.url, compatibility, dev: { port: 1337, strictPort: true } },
  Effect.gen(function* () {
    const logFormat = yield* LogFormat;
    const webOrigin = yield* WebOriginUrl;
    const loggers = new Set([logFormat === 'pretty' ? Logger.consolePretty() : Logger.consoleJson]);
    const fetch = yield* HttpRouter.toHttpEffect(
      AppLayer.pipe(
        Layer.provide(
          Layer.succeed(
            WebOrigin,
            Option.map(webOrigin, (url) => url.origin),
          ),
        ),
      ),
    );
    return { fetch: fetch.pipe(Effect.provideService(Logger.CurrentLoggers, loggers)) };
  }).pipe(Effect.provide(Cloudflare.Telemetry())),
) {}
