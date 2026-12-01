import { AppRpcSerialization, AppRpcs, rpcPath } from '@cave-stack/contracts/AppRpcs';
import { Layer } from 'effect';
import { SecureRandom } from 'effect/crypto';
import { HttpRouter } from 'effect/http';
import { RpcServer } from 'effect/rpc';

import { TodoHandlersLayer } from '#modules/Todo/Handlers.ts';
import { TodoService } from '#modules/Todo/TodoService.ts';

import { RpcDefectBoundaryLayer } from './RpcDefectBoundary.ts';

export const RpcLayer = RpcServer.layer(AppRpcs).pipe(
  Layer.merge(HttpRouter.cors({ allowedMethods: ['POST'], credentials: false })),
  Layer.provide(TodoHandlersLayer),
  Layer.provide(RpcDefectBoundaryLayer),
  Layer.provide(TodoService.layer),
  Layer.provide(SecureRandom.layerWebCrypto),
  Layer.provide(RpcServer.layerProtocolHttp({ path: rpcPath })),
  Layer.provide(AppRpcSerialization),
);
