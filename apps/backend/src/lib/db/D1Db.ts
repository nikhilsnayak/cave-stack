import * as Cloudflare from '@alchemy.run/cloudflare';
import * as SQL from '@alchemy.run/cloudflare/D1/SQL';
import { Effect, Layer } from 'effect';

import { Database } from '#database';

import { DbService } from './DbService.ts';

export const D1DbLayer = Layer.effect(
  DbService,
  Effect.gen(function* () {
    const d1 = yield* Cloudflare.D1.QueryDatabase(Database);
    return yield* SQL.D1(d1);
  }),
).pipe(Layer.provide(Cloudflare.D1.QueryDatabaseBinding));
