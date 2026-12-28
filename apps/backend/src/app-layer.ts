import * as Cloudflare from '@alchemy.run/cloudflare';
import { AppRpcs, AppRpcSerializationLayer, rpcPath } from '@cave-stack/contracts/app-rpcs';
import { Layer } from 'effect';
import { SecureRandom } from 'effect/crypto';
import { RpcServer } from 'effect/rpc';

import { CloudflareD1Layer } from '#lib/db/cloudflare-d1.ts';
import { RpcDefectBoundaryMiddlewareLayer } from '#lib/rpc/rpc-defect-boundary.ts';
import { TodoHandlersLayer } from '#modules/todo/handlers.ts';

const RpcLayer = RpcServer.layer(AppRpcs).pipe(
  Layer.provide(TodoHandlersLayer),
  Layer.provide(RpcDefectBoundaryMiddlewareLayer),
);

export const AppLayer = RpcLayer.pipe(
  Layer.provide([CloudflareD1Layer, SecureRandom.layerWebCrypto]),
  Layer.provide(Cloudflare.D1.QueryDatabaseBinding),
  Layer.provide(RpcServer.layerProtocolHttp({ path: rpcPath })),
  Layer.provide(AppRpcSerializationLayer),
);
