import { AppUnavailable } from '@cave-stack/contracts/AppRpcs';
import { Membership, MissingSelection, Playlist } from '@cave-stack/contracts/modules/Playlist';
import { Command, Query } from '@effect/ui';
import { Effect, Schema } from 'effect';
import { RpcClientError } from 'effect/rpc';

import { AppRpcClient, libraryReadTimeout, recoverRpcDefect } from '#internal/Rpc.ts';

const readError = Schema.Union([AppUnavailable, RpcClientError.RpcClientError]);
export class Playlists extends Query.Service<Playlists>()('Playlist/List', {
  args: {},
  staleTime: '30 seconds',
  success: Schema.Array(Playlist),
  error: readError,
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;
      return () => client['Playlist.List']().pipe(libraryReadTimeout, recoverRpcDefect);
    }),
  );
}
export class AddTrack extends Command.Service<AddTrack>()('Playlist/AddTrack', {
  args: Membership.fields,
  success: Schema.Void,
  error: Schema.Union([readError, MissingSelection]),
  invalidates: () => [Playlists],
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;
      return (input) => client['Playlist.AddTrack'](input).pipe(recoverRpcDefect);
    }),
  );
}
export class RemoveTrack extends Command.Service<RemoveTrack>()('Playlist/RemoveTrack', {
  args: Membership.fields,
  success: Schema.Void,
  error: readError,
  invalidates: () => [Playlists],
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;
      return (input) => client['Playlist.RemoveTrack'](input).pipe(recoverRpcDefect);
    }),
  );
}
