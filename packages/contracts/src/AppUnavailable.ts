import { Schema } from 'effect';

export class AppUnavailable extends Schema.TaggedError<
  AppUnavailable,
  { readonly brand: unique symbol }
>()('AppUnavailable', {}) {}
