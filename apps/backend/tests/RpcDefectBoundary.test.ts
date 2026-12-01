import { RpcDefectBoundary } from '@cave-stack/contracts/AppRpcs';
import { assert, it } from '@effect/vitest';
import { Effect, Layer, Logger, Schema } from 'effect';
import { SecureRandom } from 'effect/crypto';
import { HttpRouter } from 'effect/http';
import { Rpc, RpcGroup, RpcSerialization, RpcServer } from 'effect/rpc';

import { RpcDefectBoundaryLayer } from '#internal/RpcDefectBoundary.ts';

it.effect('answers a defect with InternalServerError and keeps its details private', () =>
  Effect.gen(function* () {
    const defect = new Error('private database detail');
    const TestRpcs = RpcGroup.make(Rpc.make('Test.Defect', { success: Schema.Void })).middleware(
      RpcDefectBoundary,
    );
    const layer = RpcServer.layer(TestRpcs).pipe(
      Layer.provide(TestRpcs.toLayer({ 'Test.Defect': () => Effect.die(defect) })),
      Layer.provide(RpcDefectBoundaryLayer),
      Layer.provide(SecureRandom.layerWebCrypto),
      Layer.provide(RpcServer.layerProtocolHttp({ path: '/rpc' })),
      Layer.provide(RpcSerialization.layerNdjson),
      Layer.provide(Logger.layer([])),
    );
    const app = HttpRouter.toWebHandler(layer, { disableLogger: true });
    yield* Effect.addFinalizer(() => Effect.promise(() => app.dispose()));

    const response = yield* Effect.promise(() =>
      app.handler(
        new Request('https://backend.test/rpc', {
          method: 'POST',
          headers: { 'content-type': 'application/ndjson' },
          body: '{"_tag":"Request","id":"1","tag":"Test.Defect","payload":null,"headers":[]}\n',
        }),
      ),
    );
    const body = yield* Effect.promise(() => response.text());
    assert.include(body, 'InternalServerError');
    assert.notInclude(body, defect.message);
  }),
);
