import { RpcDefectBoundaryMiddleware } from '@cave-stack/contracts/lib/middleware';
import { assert, layer } from '@effect/vitest';
import { Effect, Layer, Logger, Schema, Struct } from 'effect';
import { SecureRandom } from 'effect/crypto';
import { Rpc, RpcGroup, RpcTest } from 'effect/rpc';

import { RpcDefectBoundaryMiddlewareLayer } from './rpc-defect-boundary.ts';

const TestRpcs = RpcGroup.make(Rpc.make('Test.Defect', { success: Schema.Void })).middleware(
  RpcDefectBoundaryMiddleware,
);

const DefectBackendLayer = Layer.mergeAll(
  TestRpcs.toLayer({ 'Test.Defect': () => Effect.die(new Error('private database detail')) }),
  RpcDefectBoundaryMiddlewareLayer,
  Logger.layer([]),
).pipe(Layer.provide(SecureRandom.layerWebCrypto));

layer(DefectBackendLayer)('RpcDefectBoundary', (it) => {
  it.effect('answers a defect with InternalServerError and keeps its details private', () =>
    Effect.gen(function* () {
      const client = yield* RpcTest.makeClient(TestRpcs);
      const failure = yield* client['Test.Defect']().pipe(Effect.flip);
      assert.strictEqual(failure._tag, 'InternalServerError');
      assert.sameMembers(Struct.keys(failure), ['_tag', 'errorId']);
    }),
  );
});
