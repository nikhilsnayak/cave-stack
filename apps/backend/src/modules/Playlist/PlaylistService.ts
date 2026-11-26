import {
  PlaylistKey,
  PlaylistRecord,
  Playlist,
  Membership,
} from '@cave-stack/contracts/modules/Playlist';
import { Context, Effect, Layer, Schema } from 'effect';
import { SqlSchema } from 'effect/sql';

import { DbService } from '#db';
export class PlaylistService extends Context.Service<PlaylistService>()(
  '@cave-stack/backend/PlaylistService',
  {
    make: Effect.gen(function* () {
      const sql = yield* DbService;
      const list = Effect.fn('PlaylistService.list')(
        SqlSchema.findAll({
          Request: Schema.Void,
          Result: Schema.Struct({
            ...Playlist.fields,
            trackIds: Schema.fromJsonString(Playlist.fields.trackIds),
          }),
          execute: () => sql`
            SELECT p.id, p.title, (
              SELECT json_group_array(track_id ORDER BY position)
              FROM playlist_tracks WHERE playlist_id = p.id
            ) AS trackIds
            FROM playlists p ORDER BY p.title, p.id
          `,
        }),
      );
      const add = Effect.fn('PlaylistService.add')(
        SqlSchema.findOne({
          Request: Membership,
          Result: Membership,
          execute: ({ playlistId, trackId }) => sql`
            INSERT INTO playlist_tracks (playlist_id, track_id)
            SELECT p.id, t.id FROM playlists p CROSS JOIN tracks t
            WHERE p.id = ${playlistId} AND t.id = ${trackId}
            ON CONFLICT(playlist_id, track_id) DO UPDATE SET track_id = excluded.track_id
            RETURNING playlist_id AS playlistId, track_id AS trackId
          `,
        }),
        Effect.asVoid,
      );
      const remove = Effect.fn('PlaylistService.remove')(
        SqlSchema.void({
          Request: Membership,
          execute: ({ playlistId, trackId }) =>
            sql`DELETE FROM playlist_tracks WHERE playlist_id=${playlistId} AND track_id=${trackId}`,
        }),
      );
      const create = Effect.fn('PlaylistService.create')(
        SqlSchema.findOne({
          Request: PlaylistRecord,
          Result: PlaylistRecord,
          execute: ({ id, title }) => sql`
            INSERT INTO playlists (id, title) VALUES (${id}, ${title})
            ON CONFLICT(id) DO UPDATE SET id = excluded.id WHERE playlists.title = excluded.title
            RETURNING id, title`,
        }),
      );
      const update = Effect.fn('PlaylistService.update')(
        SqlSchema.findOne({
          Request: PlaylistRecord,
          Result: PlaylistRecord,
          execute: ({ id, title }) => sql`
          UPDATE playlists SET title = ${title} WHERE id = ${id} RETURNING id, title`,
        }),
      );
      const destroy = Effect.fn('PlaylistService.delete')(
        SqlSchema.void({
          Request: PlaylistKey,
          execute: ({ id }) => sql`DELETE FROM playlists WHERE id = ${id}`,
        }),
      );
      return { create, update, destroy, list, add, remove };
    }),
  },
) {
  static readonly layer = Layer.effect(this, this.make);
}
