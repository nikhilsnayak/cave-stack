import { Schema } from 'effect';
import { Rpc, RpcGroup } from 'effect/rpc';

import { TodoNotFound } from './Errors.ts';
import { Todo, TodoCreateInput, TodoKey, TodoStatusInput } from './Schemas.ts';

export const TodoRpcs = RpcGroup.make(
  Rpc.make('List', { payload: Schema.Void, success: Schema.Array(Todo) }),
  Rpc.make('Create', { payload: TodoCreateInput, success: Todo }),
  Rpc.make('SetStatus', { payload: TodoStatusInput, success: Todo, error: TodoNotFound }),
  Rpc.make('Delete', { payload: TodoKey, error: TodoNotFound }),
).prefix('Todo.');
