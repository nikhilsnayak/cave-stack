import { Schema } from 'effect';
import { Rpc, RpcGroup } from 'effect/rpc';

import { Idempotent } from '#lib/request-policy.ts';

import { TodoNotFound } from './errors.ts';
import { Todo, TodoCreateInput, TodoKey, TodoStatusInput } from './schemas.ts';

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
