import { RpcSerialization } from 'effect/rpc';

import { TodoRpcs } from '#modules/Todo/Rpcs.ts';

import { RpcDefectBoundaryMiddleware } from './RpcMiddleware.ts';

export const AppRpcs = TodoRpcs.middleware(RpcDefectBoundaryMiddleware);

export const rpcPath = '/rpc';
export const AppRpcSerialization = RpcSerialization.layerNdjson;
