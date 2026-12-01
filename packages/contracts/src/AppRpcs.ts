import { RpcMiddleware, RpcSerialization } from 'effect/rpc';

import { InternalServerError } from '#internal/InternalServerError.ts';
import { TodoRpcs } from '#modules/Todo/Rpcs.ts';

export class RpcDefectBoundary extends RpcMiddleware.Service<RpcDefectBoundary>()(
  '@cave-stack/contracts/RpcDefectBoundary',
  { error: InternalServerError },
) {}

export const AppRpcs = TodoRpcs.middleware(RpcDefectBoundary);

export const rpcPath = '/rpc';
export const AppRpcSerialization = RpcSerialization.layerNdjson;
