import * as Cloudflare from '@alchemy.run/cloudflare';
import { AppRpcSerialization, rpcPath } from '@cave-stack/contracts/AppRpcs';
import { Config, Effect, Layer, Option } from 'effect';
import { SecureRandom } from 'effect/crypto';
import { HttpRouter } from 'effect/http';
import { RpcServer } from 'effect/rpc';

import { D1DbLayer } from '#lib/db/D1Db.ts';
import { TodoService } from '#modules/Todo/TodoService.ts';

import { HealthRoute } from './HealthRoute.ts';
import { RpcLayer } from './Rpc.ts';

const CorsLayer = Layer.unwrap(
  Effect.gen(function* () {
    const webUrl = yield* Config.option(Config.URL('WEB_ORIGIN'));
    return HttpRouter.cors({
      allowedOrigins: Option.toArray(Option.map(webUrl, (url) => url.origin)),
      allowedMethods: ['POST'],
      credentials: false,
    });
  }),
);

export const AppLayer = Layer.mergeAll(RpcLayer, HealthRoute, CorsLayer).pipe(
  Layer.provide(TodoService.layer),
  Layer.provide([D1DbLayer, SecureRandom.layerWebCrypto]),
  Layer.provide(Cloudflare.D1.QueryDatabaseBinding),
  Layer.provide(RpcServer.layerProtocolHttp({ path: rpcPath })),
  Layer.provide(AppRpcSerialization),
);
