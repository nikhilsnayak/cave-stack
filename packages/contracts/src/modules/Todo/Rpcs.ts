import { Schema } from 'effect';
import { Rpc, RpcGroup } from 'effect/rpc';

import { Idempotent } from '#lib/RequestPolicy.ts';

import { TodoNotFound } from './Errors.ts';
import { Todo, TodoCreateInput, TodoKey, TodoStatusInput } from './Schemas.ts';

export const TodoRpcs = RpcGroup.make(
  Rpc.make('List', { payload: Schema.Void, success: Schema.Array(Todo) }).annotate(
    Idempotent,
    true,
  ),
  Rpc.make('Create', { payload: TodoCreateInput, success: Todo }),
  Rpc.make('SetStatus', {
    payload: TodoStatusInput,
    success: Todo,
    error: TodoNotFound,
  }).annotate(Idempotent, true),
  Rpc.make('Delete', { payload: TodoKey, error: TodoNotFound }).annotate(Idempotent, true),
).prefix('Todo.');
