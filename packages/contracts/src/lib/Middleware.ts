import { RpcMiddleware } from 'effect/rpc';

import { InternalServerError } from './Errors.ts';

export class RpcDefectBoundaryMiddleware extends RpcMiddleware.Service<RpcDefectBoundaryMiddleware>()(
  '@cave-stack/contracts/lib/Middleware/RpcDefectBoundaryMiddleware',
  { error: InternalServerError },
) {}
