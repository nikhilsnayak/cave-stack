import * as Cloudflare from '@alchemy.run/cloudflare';
import { AppRpcs, AppRpcSerialization, rpcPath } from '@cave-stack/contracts/AppRpcs';
import { Layer } from 'effect';
import { SecureRandom } from 'effect/crypto';
import { RpcServer } from 'effect/rpc';

import { D1DbLayer } from '#lib/db/D1Db.ts';
import { RpcDefectBoundaryMiddlewareLayer } from '#lib/rpc/RpcDefectBoundary.ts';
import { TodoHandlersLayer } from '#modules/Todo/Handlers.ts';

const RpcLayer = RpcServer.layer(AppRpcs).pipe(
  Layer.provide(TodoHandlersLayer),
  Layer.provide(RpcDefectBoundaryMiddlewareLayer),
);

export const AppLayer = RpcLayer.pipe(
  Layer.provide([D1DbLayer, SecureRandom.layerWebCrypto]),
  Layer.provide(Cloudflare.D1.QueryDatabaseBinding),
  Layer.provide(RpcServer.layerProtocolHttp({ path: rpcPath })),
  Layer.provide(AppRpcSerialization),
);
