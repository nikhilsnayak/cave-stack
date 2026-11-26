import { Schema } from 'effect';
export const TrackId = Schema.String.check(Schema.isPattern(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).pipe(
  Schema.brand('TrackId'),
);
export type TrackId = typeof TrackId.Type;
export const TrackInput = Schema.Struct({
  title: Schema.Trimmed.check(Schema.isNonEmpty()),
  artist: Schema.Trimmed.check(Schema.isNonEmpty()),
});
export const TrackKey = Schema.Struct({ id: TrackId });
export const Track = Schema.Struct({ ...TrackKey.fields, ...TrackInput.fields });
export class TrackAlreadyExists extends Schema.TaggedError<
  TrackAlreadyExists,
  { readonly brand: unique symbol }
>()('TrackAlreadyExists', TrackKey.fields) {}
export class TrackNotFound extends Schema.TaggedError<
  TrackNotFound,
  { readonly brand: unique symbol }
>()('TrackNotFound', TrackKey.fields) {}
export type Track = typeof Track.Type;
