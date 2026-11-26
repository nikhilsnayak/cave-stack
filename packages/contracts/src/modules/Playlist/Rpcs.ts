import { Schema } from 'effect';
import { Rpc, RpcGroup } from 'effect/rpc';

import { AppUnavailable } from '#internal/AppUnavailable.ts';

import {
  Playlist,
  PlaylistAlreadyExists,
  PlaylistKey,
  PlaylistNotFound,
  PlaylistRecord,
  Membership,
  MissingSelection,
} from './Schemas.ts';
export const PlaylistRpcs = RpcGroup.make(
  Rpc.make('Create', {
    payload: PlaylistRecord,
    success: PlaylistRecord,
    error: Schema.Union([PlaylistAlreadyExists, AppUnavailable]),
  }),
  Rpc.make('Update', {
    payload: PlaylistRecord,
    success: PlaylistRecord,
    error: Schema.Union([PlaylistNotFound, AppUnavailable]),
  }),
  Rpc.make('Delete', { payload: PlaylistKey, success: Schema.Void, error: AppUnavailable }),
  Rpc.make('List', {
    payload: Schema.Void,
    success: Schema.Array(Playlist),
    error: AppUnavailable,
  }),
  Rpc.make('AddTrack', {
    payload: Membership,
    success: Schema.Void,
    error: Schema.Union([MissingSelection, AppUnavailable]),
  }),
  Rpc.make('RemoveTrack', { payload: Membership, success: Schema.Void, error: AppUnavailable }),
).prefix('Playlist.');
