import * as Cloudflare from '@alchemy.run/cloudflare';
import * as SQL from '@alchemy.run/cloudflare/D1/SQL';
import { Effect, Layer } from 'effect';
import { SqlClient } from 'effect/sql';

import { snakeCaseColumns } from './column-names.ts';

const Database = Cloudflare.D1.Database('CaveStackDb', {
  migrations: `${import.meta.dirname}/migrations`,
});

export const CloudflareD1Layer = Layer.effect(
  SqlClient.SqlClient,
  Effect.gen(function* () {
    const d1 = yield* Cloudflare.D1.QueryDatabase(Database);

    return yield* SQL.D1(d1, snakeCaseColumns);
  }),
);
