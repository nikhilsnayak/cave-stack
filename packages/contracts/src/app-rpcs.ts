import { RpcSerialization } from 'effect/rpc';

import { RpcDefectBoundaryMiddleware } from '#lib/middleware.ts';
import { TodoRpcs } from '#modules/todo/rpcs.ts';

export const AppRpcs = TodoRpcs.middleware(RpcDefectBoundaryMiddleware);

export const rpcPath = '/rpc';
export const AppRpcSerializationLayer = RpcSerialization.layerNdjson;
