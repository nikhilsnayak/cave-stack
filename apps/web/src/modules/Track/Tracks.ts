import { AppUnavailable } from '@cave-stack/contracts/AppRpcs';
import { Track } from '@cave-stack/contracts/modules/Track';
import { Query } from '@effect/ui';
import { Effect, Schema } from 'effect';
import { RpcClientError } from 'effect/rpc';

import { AppRpcClient, libraryReadTimeout, recoverRpcDefect } from '#internal/Rpc.ts';

export class Tracks extends Query.Service<Tracks>()('Track/List', {
  args: {},
  staleTime: '30 seconds',
  success: Schema.Array(Track),
  error: Schema.Union([AppUnavailable, RpcClientError.RpcClientError]),
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;
      return () => client['Track.List']().pipe(libraryReadTimeout, recoverRpcDefect);
    }),
  );
}
