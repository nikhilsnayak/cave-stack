import * as Cloudflare from '@alchemy.run/cloudflare';
import { AppRpcs, AppRpcSerialization, rpcPath } from '@cave-stack/contracts/AppRpcs';
import { Config, Effect, Layer, Option } from 'effect';
import { SecureRandom } from 'effect/crypto';
import { HttpRouter } from 'effect/http';
import { RpcServer } from 'effect/rpc';

import { D1DbLayer } from '#lib/db/D1Db.ts';
import { HealthRoute } from '#lib/http/HealthRoute.ts';
import { RpcDefectBoundaryMiddlewareLayer } from '#lib/rpc/RpcDefectBoundary.ts';
import { TodoHandlersLayer } from '#modules/Todo/Handlers.ts';
import { TodoService } from '#modules/Todo/TodoService.ts';

const RpcLayer = RpcServer.layer(AppRpcs).pipe(
  Layer.provide(TodoHandlersLayer),
  Layer.provide(RpcDefectBoundaryMiddlewareLayer),
);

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
