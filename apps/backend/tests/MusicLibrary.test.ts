import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { WorkerBundle } from '@alchemy.run/cloudflare/Workers/Sources/Rolldown';
import { splitSqliteStatements } from '@alchemy.run/sql/SqlFile';
import { AppRpcs } from '@cave-stack/contracts/AppRpcs';
import { PlaylistId } from '@cave-stack/contracts/modules/Playlist';
import { TrackId } from '@cave-stack/contracts/modules/Track';
import * as NodeServices from '@effect/platform-node/NodeServices';
import { assert, it } from '@effect/vitest';
import { Effect, Layer } from 'effect';
import { FetchHttpClient } from 'effect/http';
import { RpcClient, RpcSerialization } from 'effect/rpc';
import { Miniflare } from 'miniflare';

it.live(
  'adding a track twice keeps its position and removing it preserves other playlists',
  () =>
    Effect.gen(function* () {
      const compatibilityDate = '2026-10-26';
      const bundle = yield* WorkerBundle.pipe(
        Effect.flatMap((bundler) =>
          bundler.build({
            id: 'Backend',
            main: fileURLToPath(new URL('../Backend.ts', import.meta.url)),
            entry: { kind: 'effect', exports: {} },
            compatibility: { date: compatibilityDate, flags: [] },
            stack: { name: 'CaveStack', stage: 'test' },
            extraOptions: undefined,
          }),
        ),
        Effect.provide(NodeServices.layer),
      );
      const runtime = yield* Effect.acquireRelease(
        Effect.sync(
          () =>
            new Miniflare({
              workers: [
                {
                  config: {
                    name: 'backend',
                    compatibilityDate,
                    env: {
                      CaveStackDb: { type: 'd1', id: 'cave-stack-db' },
                    },
                    manifest: {
                      mainModule: bundle.files[0].path,
                      modules: Object.fromEntries(
                        bundle.files.map(({ path, content }) => [
                          path,
                          {
                            type: path.endsWith('.map') ? ('sourcemap' as const) : ('esm' as const),
                            contents:
                              typeof content === 'string' ? content : Uint8Array.from(content),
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
      const db = yield* Effect.promise(() => runtime.getD1Database('CaveStackDb'));
      const directory = new URL('../migrations/', import.meta.url);
      for (const file of readdirSync(directory)
        .filter((name) => name.endsWith('.sql'))
        .sort()) {
        const migration = readFileSync(new URL(file, directory), 'utf8');
        const statements = splitSqliteStatements(migration).map((statement) =>
          db.prepare(statement),
        );
        yield* Effect.promise(() => db.batch(statements));
      }
      const origin = yield* Effect.promise(() => runtime.ready);
      const protocol = RpcClient.layerProtocolHttp({
        url: new URL('/rpc', origin).href,
      }).pipe(Layer.provide(RpcSerialization.layerNdjson), Layer.provide(FetchHttpClient.layer));
      const client = yield* RpcClient.make(AppRpcs).pipe(Effect.provide(protocol));
      const tracks = yield* client['Track.List']();
      const trackId = TrackId.make('after-hours');
      assert.isTrue(tracks.some((t) => t.id === trackId));
      const road = { playlistId: PlaylistId.make('road-trip'), trackId };
      const late = { playlistId: PlaylistId.make('late-night'), trackId };
      for (const input of [road, late, road]) {
        yield* client['Playlist.AddTrack'](input);
      }
      const lists = yield* client['Playlist.List']();
      assert.deepEqual(lists.find((p) => p.id === road.playlistId)?.trackIds, [
        TrackId.make('coast-road'),
        trackId,
      ]);
      yield* client['Playlist.RemoveTrack'](road);
      const changed = yield* client['Playlist.List']();
      assert.deepEqual(changed.find((p) => p.id === road.playlistId)?.trackIds, [
        TrackId.make('coast-road'),
      ]);
      assert.include(changed.find((p) => p.id === late.playlistId)?.trackIds ?? [], trackId);
      const failure = yield* client['Playlist.AddTrack']({
        ...road,
        trackId: TrackId.make('missing'),
      }).pipe(Effect.flip);
      assert.equal(failure._tag, 'MissingSelection');

      const trackInput = {
        id: TrackId.make('new-song'),
        title: 'New song',
        artist: 'First artist',
      };
      const playlistInput = { id: PlaylistId.make('new-set'), title: 'New set' };
      yield* client['Track.Create'](trackInput);
      yield* client['Playlist.Create'](playlistInput);
      const song = yield* client['Track.Create'](trackInput);
      const set = yield* client['Playlist.Create'](playlistInput);
      assert.deepEqual(song, trackInput);
      assert.deepEqual(set, playlistInput);
      yield* client['Playlist.AddTrack']({ trackId: song.id, playlistId: set.id });
      yield* client['Playlist.AddTrack']({ trackId: song.id, playlistId: late.playlistId });
      yield* client['Track.Update']({ ...song, title: 'Renamed song', artist: 'Second artist' });
      yield* client['Playlist.Update']({ ...set, title: 'Renamed set' });
      const trackConflict = yield* client['Track.Create'](trackInput).pipe(Effect.flip);
      const playlistConflict = yield* client['Playlist.Create'](playlistInput).pipe(Effect.flip);
      assert.equal(trackConflict._tag, 'TrackAlreadyExists');
      assert.equal(playlistConflict._tag, 'PlaylistAlreadyExists');
      const renamed = yield* client['Playlist.List']();
      assert.deepEqual(
        renamed.find((p) => p.id === set.id),
        { ...set, title: 'Renamed set', trackIds: [song.id] },
      );
      yield* client['Playlist.Delete']({ id: set.id });
      const remaining = yield* client['Track.List']();
      assert.deepEqual(
        remaining.find((t) => t.id === song.id),
        { ...song, title: 'Renamed song', artist: 'Second artist' },
      );
      yield* client['Track.Delete']({ id: song.id });
      const afterDelete = yield* client['Playlist.List']();
      assert.deepEqual(afterDelete.find((p) => p.id === late.playlistId)?.trackIds, [
        TrackId.make('soft-focus'),
        trackId,
      ]);
      assert.isFalse(afterDelete.some((p) => p.id === set.id));
      const missing = yield* client['Track.Update'](song).pipe(Effect.flip);
      assert.equal(missing._tag, 'TrackNotFound');
    }),
  30_000,
);
