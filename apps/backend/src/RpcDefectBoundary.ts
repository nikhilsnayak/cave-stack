import { RpcDefectBoundary as RpcDefectBoundaryService } from '@cave-stack/contracts/AppRpcs';
import { InternalServerError } from '@cave-stack/contracts/InternalServerError';
import { Cause, Effect, Layer } from 'effect';
import { SecureRandom } from 'effect/crypto';

export const RpcDefectBoundaryLayer = Layer.effect(
  RpcDefectBoundaryService,
  Effect.gen(function* () {
    const random = yield* SecureRandom.SecureRandom;
    return RpcDefectBoundaryService.of((effect, { requestId, rpc }) =>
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
