import { RpcMiddleware } from 'effect/rpc';

import { InternalServerError } from './InternalServerError.ts';

export class RpcDefectBoundaryMiddleware extends RpcMiddleware.Service<RpcDefectBoundaryMiddleware>()(
  '@cave-stack/contracts/RpcDefectBoundaryMiddleware',
  { error: InternalServerError },
) {}
