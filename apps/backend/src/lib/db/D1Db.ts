import * as Cloudflare from '@alchemy.run/cloudflare';
import * as SQL from '@alchemy.run/cloudflare/D1/SQL';
import * as SQLiteD1Drizzle from 'drizzle-orm/effect-d1';
import { Effect, Layer } from 'effect';

import { Database } from '#database';

import { DbService } from './DbService.ts';

export const D1DbLayer = Layer.effect(
  DbService,
  Effect.gen(function* () {
    const d1 = yield* Cloudflare.D1.QueryDatabase(Database);
    return yield* SQLiteD1Drizzle.makeWithDefaults({}).pipe(Effect.provide(SQL.D1Layer(d1)));
  }),
).pipe(Layer.provide(Cloudflare.D1.QueryDatabaseBinding));
