import { RpcSerialization } from 'effect/rpc';

import { RpcDefectBoundaryMiddleware } from '#lib/Middleware.ts';
import { TodoRpcs } from '#modules/Todo/Rpcs.ts';

export const AppRpcs = TodoRpcs.middleware(RpcDefectBoundaryMiddleware);

export const rpcPath = '/rpc';
export const AppRpcSerializationLayer = RpcSerialization.layerNdjson;
