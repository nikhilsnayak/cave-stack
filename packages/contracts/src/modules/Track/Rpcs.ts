import { Schema } from 'effect';
import { Rpc, RpcGroup } from 'effect/rpc';

import { AppUnavailable } from '#internal/AppUnavailable.ts';

import { Track, TrackAlreadyExists, TrackKey, TrackNotFound } from './Schemas.ts';
export const TrackRpcs = RpcGroup.make(
  Rpc.make('Create', {
    payload: Track,
    success: Track,
    error: Schema.Union([TrackAlreadyExists, AppUnavailable]),
  }),
  Rpc.make('Update', {
    payload: Track,
    success: Track,
    error: Schema.Union([TrackNotFound, AppUnavailable]),
  }),
  Rpc.make('Delete', { payload: TrackKey, success: Schema.Void, error: AppUnavailable }),
  Rpc.make('List', { payload: Schema.Void, success: Schema.Array(Track), error: AppUnavailable }),
).prefix('Track.');
