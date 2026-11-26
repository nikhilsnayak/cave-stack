import { Schema } from 'effect';

import { TrackId } from '#modules/Track/Schemas.ts';
export const PlaylistId = Schema.String.check(Schema.isPattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).pipe(
  Schema.brand('PlaylistId'),
);
export type PlaylistId = typeof PlaylistId.Type;
export const PlaylistInput = Schema.Struct({ title: Schema.Trimmed.check(Schema.isNonEmpty()) });
export const PlaylistKey = Schema.Struct({ id: PlaylistId });
export const PlaylistRecord = Schema.Struct({ ...PlaylistKey.fields, ...PlaylistInput.fields });
export class PlaylistAlreadyExists extends Schema.TaggedError<
  PlaylistAlreadyExists,
  { readonly brand: unique symbol }
>()('PlaylistAlreadyExists', PlaylistKey.fields) {}
export class PlaylistNotFound extends Schema.TaggedError<
  PlaylistNotFound,
  { readonly brand: unique symbol }
>()('PlaylistNotFound', PlaylistKey.fields) {}
export const Playlist = Schema.Struct({
  ...PlaylistRecord.fields,
  trackIds: Schema.Array(TrackId),
});
export type Playlist = typeof Playlist.Type;
export const Membership = Schema.Struct({ playlistId: PlaylistId, trackId: TrackId });
export class MissingSelection extends Schema.TaggedError<
  MissingSelection,
  { readonly brand: unique symbol }
>()('MissingSelection', Membership.fields) {}
