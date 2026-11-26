import { assert, it } from '@effect/vitest';
import { Effect, Fiber, Layer } from 'effect';
import { HttpClient } from 'effect/http';
import { RpcClient, RpcSerialization } from 'effect/rpc';
import { TestClock } from 'effect/testing';

import { AppRpcClient } from '#internal/Rpc.ts';
import { Playlists } from '#modules/Playlist/Playlists.ts';
import { Tracks } from '#modules/Track/Tracks.ts';

it.effect('a stalled library read settles with a recoverable error for both collections', () => {
  const protocol = RpcClient.layerProtocolHttp({ url: 'https://library.test/rpc' }).pipe(
    Layer.provide(RpcSerialization.layerNdjson),
    Layer.provide(
      Layer.succeed(
        HttpClient.HttpClient,
        HttpClient.make(() => Effect.never),
      ),
    ),
  );
  return Effect.gen(function* () {
    const tracks = yield* Tracks;
    const playlists = yield* Playlists;
    const reads = yield* Effect.all([Effect.flip(tracks({})), Effect.flip(playlists({}))], {
      concurrency: 'unbounded',
    }).pipe(Effect.forkChild);
    yield* TestClock.adjust('10 seconds');
    const errors = yield* Fiber.join(reads);
    assert.deepEqual(
      errors.map((error) => error._tag),
      ['AppUnavailable', 'AppUnavailable'],
    );
  }).pipe(
    Effect.provide(
      Layer.merge(Tracks.layer, Playlists.layer).pipe(
        Layer.provide(AppRpcClient.layer),
        Layer.provide(protocol),
      ),
    ),
  );
});
