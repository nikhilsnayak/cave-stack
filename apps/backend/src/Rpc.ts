import { AppRpcs } from '@cave-stack/contracts/AppRpcs';
import { Layer } from 'effect';
import { HttpRouter } from 'effect/http';
import { RpcSerialization, RpcServer } from 'effect/rpc';

import { PlaylistHandlersLayer } from '#modules/Playlist/Handlers.ts';
import { PlaylistService } from '#modules/Playlist/PlaylistService.ts';
import { TrackHandlersLayer } from '#modules/Track/Handlers.ts';
import { TrackService } from '#modules/Track/TrackService.ts';

export const RpcLayer = RpcServer.layer(AppRpcs).pipe(
  Layer.merge(HttpRouter.cors({ allowedMethods: ['POST'], credentials: false })),
  Layer.provide(Layer.merge(TrackHandlersLayer, PlaylistHandlersLayer)),
  Layer.provide(Layer.merge(TrackService.layer, PlaylistService.layer)),
  Layer.provide(RpcServer.layerProtocolHttp({ path: '/rpc' })),
  Layer.provide(RpcSerialization.layerNdjson),
);
