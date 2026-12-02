import { InternalServerError } from '@cave-stack/contracts/InternalServerError';
import { RpcDefectBoundaryMiddleware } from '@cave-stack/contracts/RpcMiddleware';
import { Cause, Effect, Layer } from 'effect';
import { SecureRandom } from 'effect/crypto';

export const RpcDefectBoundaryMiddlewareLayer = Layer.effect(
  RpcDefectBoundaryMiddleware,
  Effect.gen(function* () {
    const random = yield* SecureRandom.SecureRandom;
    return RpcDefectBoundaryMiddleware.of((effect, { requestId, rpc }) =>
      effect.pipe(
        Effect.catchCauseIf(Cause.hasDies, (cause) =>
          Effect.gen(function* () {
            const errorId = yield* random.uuidV7();
            yield* Effect.logError('Unhandled RPC defect.', cause).pipe(
              Effect.annotateLogs({ errorId }),
            );
            return yield* new InternalServerError({ errorId });
          }),
        ),
        Effect.annotateLogs({ rpc: rpc._tag, requestId }),
      ),
    );
  }),
);
