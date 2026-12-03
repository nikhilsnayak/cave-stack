import { Schema } from 'effect';

import { TodoKey } from './Schemas.ts';

export class TodoNotFound extends Schema.TaggedError<
  TodoNotFound,
  { readonly brand: unique symbol }
>()('TodoNotFound', TodoKey.fields) {}
