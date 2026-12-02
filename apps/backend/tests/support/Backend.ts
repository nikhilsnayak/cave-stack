import { fileURLToPath } from 'node:url';

import { WorkerBundle } from '@alchemy.run/cloudflare/Workers/Sources/Rolldown';
import { listSqlFiles, splitSqliteStatements } from '@alchemy.run/sql/SqlFile';
import { AppRpcSerialization, AppRpcs, rpcPath } from '@cave-stack/contracts/AppRpcs';
import * as NodeServices from '@effect/platform-node/NodeServices';
import { Context, Effect, Layer } from 'effect';
import { FetchHttpClient } from 'effect/http';
import { RpcClient } from 'effect/rpc';
import { Miniflare } from 'miniflare';

import { compatibility } from '../../Backend.ts';

const bundleWorker = WorkerBundle.pipe(
  Effect.flatMap((bundler) =>
    bundler.build({
      id: 'Backend',
      main: fileURLToPath(new URL('../../Backend.ts', import.meta.url)),
      entry: { kind: 'effect', exports: {} },
      compatibility,
      stack: { name: 'CaveStack', stage: 'test' },
      extraOptions: undefined,
    }),
  ),
  Effect.provide(NodeServices.layer),
);

const migrate = Effect.fn(
  function* (runtime: Miniflare) {
    const db = yield* Effect.promise(() => runtime.getD1Database('CaveStackDb'));
    const files = yield* listSqlFiles(
      fileURLToPath(new URL('../../src/lib/db/migrations/', import.meta.url)),
    );
    for (const file of files) {
      const statements = splitSqliteStatements(file.sql);
      yield* Effect.promise(() => db.batch(statements.map((statement) => db.prepare(statement))));
    }
  },
  Effect.orDie,
  Effect.provide(NodeServices.layer),
);

const makeClient = Effect.gen(function* () {
  const bundle = yield* bundleWorker;
  const runtime = yield* Effect.acquireRelease(
    Effect.sync(
      () =>
        new Miniflare({
          workers: [
            {
              config: {
                name: 'backend',
                compatibilityDate: compatibility.date,
                compatibilityFlags: compatibility.flags,
                env: { CaveStackDb: { type: 'd1', id: 'cave-stack-db' } },
                manifest: {
                  mainModule: bundle.files[0].path,
                  modules: Object.fromEntries(
                    bundle.files.map(({ path, content }) => [
                      path,
                      {
                        type: path.endsWith('.map') ? ('sourcemap' as const) : ('esm' as const),
                        contents: typeof content === 'string' ? content : Uint8Array.from(content),
                      },
                    ]),
                  ),
                },
              },
            },
          ],
        }),
    ),
    (runtime) => Effect.promise(() => runtime.dispose()),
  );
  yield* migrate(runtime);
  const origin = yield* Effect.promise(() => runtime.ready);
  const protocol = RpcClient.layerProtocolHttp({ url: new URL(rpcPath, origin).href }).pipe(
    Layer.provide(AppRpcSerialization),
    Layer.provide(FetchHttpClient.layer),
  );
  return yield* RpcClient.make(AppRpcs).pipe(Effect.provide(protocol));
});

export class BackendClient extends Context.Service<
  BackendClient,
  Effect.Success<typeof makeClient>
>()('@cave-stack/backend/tests/BackendClient') {
  static readonly layer = Layer.effect(this, makeClient);
}
