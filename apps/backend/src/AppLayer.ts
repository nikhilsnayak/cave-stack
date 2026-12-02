import * as Cloudflare from '@alchemy.run/cloudflare';
import { AppRpcSerialization, rpcPath } from '@cave-stack/contracts/AppRpcs';
import { Layer } from 'effect';
import { SecureRandom } from 'effect/crypto';
import { HttpRouter } from 'effect/http';
import { RpcServer } from 'effect/rpc';

import { D1DbLayer } from '#db';
import { TodoService } from '#modules/Todo/TodoService.ts';

import { RpcLayer } from './Rpc.ts';

const CorsLayer = HttpRouter.cors({ allowedMethods: ['POST'], credentials: false });

export const AppLayer = Layer.mergeAll(RpcLayer, CorsLayer).pipe(
  Layer.provide(TodoService.layer),
  Layer.provide([D1DbLayer, SecureRandom.layerWebCrypto]),
  Layer.provide(Cloudflare.D1.QueryDatabaseBinding),
  Layer.provide(RpcServer.layerProtocolHttp({ path: rpcPath })),
  Layer.provide(AppRpcSerialization),
);
