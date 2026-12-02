import { fileURLToPath } from 'node:url';

import { listSqlFiles, splitSqliteStatements } from '@alchemy.run/sql/SqlFile';
import * as NodeServices from '@effect/platform-node/NodeServices';
import { SqliteClient } from '@effect/sql-sqlite-node';
import { Effect, Layer } from 'effect';
import { SqlClient } from 'effect/sql';

import { snakeCaseColumns } from './ColumnNames.ts';

const migrationsDirectory = fileURLToPath(new URL('migrations', import.meta.url));

const migrate = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const files = yield* listSqlFiles(migrationsDirectory);
  for (const file of files) {
    for (const statement of splitSqliteStatements(file.sql)) {
      yield* sql.unsafe(statement);
    }
  }
});

export const SqliteDbLayer = Layer.effectDiscard(migrate).pipe(
  Layer.provideMerge(SqliteClient.layer({ filename: ':memory:', ...snakeCaseColumns })),
  Layer.provide(NodeServices.layer),
  Layer.orDie,
);
