import { fileURLToPath } from 'node:url';

import { D1 } from '@alchemy.run/cloudflare-runtime/core/bindings';
import { getPlatformProxy } from '@alchemy.run/cloudflare-runtime/core/platform-proxy';
import * as SQL from '@alchemy.run/cloudflare/D1/SQL';
import { listSqlFiles, splitSqliteStatements } from '@alchemy.run/sql/SqlFile';
import type { D1Database } from '@cloudflare/workers-types';
import * as NodeServices from '@effect/platform-node/NodeServices';
import { Effect, Layer } from 'effect';
import { SqlClient } from 'effect/sql';

import { snakeCaseColumns } from './ColumnNames.ts';

const migrationsDirectory = fileURLToPath(new URL('migrations', import.meta.url));

const localDatabase = Effect.acquireRelease(
  Effect.promise(() =>
    getPlatformProxy<{ DB: D1Database }>({ bindings: [D1.local({ binding: 'DB' })] }),
  ),
  (proxy) => Effect.promise(proxy.dispose),
).pipe(Effect.map((proxy) => proxy.env.DB));

const LocalD1ClientLayer = Layer.effect(
  SqlClient.SqlClient,
  Effect.gen(function* () {
    const database = yield* localDatabase;
    return yield* SQL.D1(Effect.succeed(database), snakeCaseColumns);
  }),
);

const migrate = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const files = yield* listSqlFiles(migrationsDirectory);
  for (const file of files) {
    for (const statement of splitSqliteStatements(file.sql)) {
      yield* sql.unsafe(statement);
    }
  }
});

export const LocalD1DbLayer = Layer.effectDiscard(migrate).pipe(
  Layer.provideMerge(LocalD1ClientLayer),
  Layer.provide(NodeServices.layer),
  Layer.orDie,
);
