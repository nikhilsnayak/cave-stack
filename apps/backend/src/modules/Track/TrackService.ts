import { TrackKey, Track } from '@cave-stack/contracts/modules/Track';
import { Context, Effect, Layer, Schema } from 'effect';
import { SqlSchema } from 'effect/sql';

import { DbService } from '#db';
export class TrackService extends Context.Service<TrackService>()(
  '@cave-stack/backend/TrackService',
  {
    make: Effect.gen(function* () {
      const sql = yield* DbService;
      const list = Effect.fn('TrackService.list')(
        SqlSchema.findAll({
          Request: Schema.Void,
          Result: Track,
          execute: () => sql`SELECT id, title, artist FROM tracks ORDER BY title, id`,
        }),
      );
      const create = Effect.fn('TrackService.create')(
        SqlSchema.findOne({
          Request: Track,
          Result: Track,
          execute: ({ id, title, artist }) => sql`
            INSERT INTO tracks (id, title, artist) VALUES (${id}, ${title}, ${artist})
            ON CONFLICT(id) DO UPDATE SET id = excluded.id
            WHERE tracks.title = excluded.title AND tracks.artist = excluded.artist
            RETURNING id, title, artist`,
        }),
      );
      const update = Effect.fn('TrackService.update')(
        SqlSchema.findOne({
          Request: Track,
          Result: Track,
          execute: ({ id, title, artist }) => sql`
          UPDATE tracks SET title = ${title}, artist = ${artist} WHERE id = ${id} RETURNING id, title, artist`,
        }),
      );
      const destroy = Effect.fn('TrackService.delete')(
        SqlSchema.void({
          Request: TrackKey,
          execute: ({ id }) => sql`DELETE FROM tracks WHERE id = ${id}`,
        }),
      );
      return { create, update, destroy, list };
    }),
  },
) {
  static readonly layer = Layer.effect(this, this.make);
}
