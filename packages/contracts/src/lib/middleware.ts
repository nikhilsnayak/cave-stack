import { RpcMiddleware } from 'effect/rpc';

import { InternalServerError } from './errors.ts';

export class RpcDefectBoundaryMiddleware extends RpcMiddleware.Service<RpcDefectBoundaryMiddleware>()(
  '@cave-stack/contracts/lib/middleware/RpcDefectBoundaryMiddleware',
  { error: InternalServerError },
) {}
