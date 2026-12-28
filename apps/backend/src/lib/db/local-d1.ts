import { connect } from '@alchemy.run/cloudflare-runtime/core/platform-proxy';
import * as SQL from '@alchemy.run/cloudflare/D1/SQL';
import { listSqlFiles, splitSqliteStatements } from '@alchemy.run/sql/SqlFile';
import type { D1Database } from '@cloudflare/workers-types';
import { NodeServices } from '@effect/platform-node';
import { Config, Effect, Layer, Schema } from 'effect';
import { SqlClient, SqlSchema } from 'effect/sql';
import { inject } from 'vite-plus/test';

import { snakeCaseColumns } from './column-names.ts';

const migrationsDirectory = `${import.meta.dirname}/migrations`;

const LocalD1ClientLayer = Layer.effect(
  SqlClient.SqlClient,
  Effect.gen(function* () {
    const poolId = yield* Config.NonEmptyString('VITEST_POOL_ID');
    const { env } = yield* Effect.promise(() =>
      connect<Record<string, D1Database>>(inject('localD1')),
    );
    const database = yield* Effect.fromNullishOr(env[poolId]);

    return yield* SQL.D1(Effect.succeed(database), snakeCaseColumns);
  }),
);

const findTablesNewestFirst = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const findTables = SqlSchema.findAll({
    Request: Schema.Void,
    Result: Schema.Struct({ name: Schema.String }),
    execute: () => sql`
      SELECT name FROM sqlite_schema
      WHERE type = 'table' AND name NOT GLOB '_cf_*' AND name NOT GLOB 'sqlite_*'
      ORDER BY rowid DESC
    `,
  });

  return yield* findTables();
});

const dropTables = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const tables = yield* findTablesNewestFirst;
  yield* Effect.forEach(tables, ({ name }) => sql`DROP TABLE ${sql(name)}`, { concurrency: 1 });
});

const migrate = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const files = yield* listSqlFiles(migrationsDirectory);
  for (const file of files) {
    for (const statement of splitSqliteStatements(file.sql)) {
      yield* sql.unsafe(statement);
    }
  }
});

const createTablesOnce = Effect.gen(function* () {
  yield* dropTables;
  yield* migrate;

  return yield* findTablesNewestFirst;
}).pipe(Effect.cached, Effect.runSync);

const emptyTables = Effect.gen(function* () {
  const sql = yield* SqlClient.SqlClient;
  const tables = yield* createTablesOnce;
  yield* Effect.forEach(tables, ({ name }) => sql`DELETE FROM ${sql(name)}`, { concurrency: 1 });
});

export const LocalD1Layer = emptyTables.pipe(
  Layer.effectDiscard,
  Layer.provideMerge(LocalD1ClientLayer),
  Layer.provide(NodeServices.layer),
  Layer.orDie,
);
