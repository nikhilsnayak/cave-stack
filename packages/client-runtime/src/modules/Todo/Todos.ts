import {
  Todo,
  TodoCreateInput,
  TodoKey,
  TodoStatusInput,
} from '@cave-stack/contracts/modules/Todo/Schemas';
import { Effect, Layer, Schema } from 'effect';
import { Command, Query } from 'effect/ui';

import { RequestError } from '#lib/rpc/RequestError.ts';
import { catchResponseDefects, withRequestPolicy } from '#lib/rpc/RequestPolicy.ts';

import { AppRpcClient } from '../../AppRpcClient.ts';

export class Todos extends Query.Service<Todos>()('Todo/Todos', {
  args: {},
  staleTime: '30 seconds',
  success: Schema.Array(Todo),
  error: RequestError,
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;
      return () => client['Todo.List']().pipe(withRequestPolicy);
    }),
  );
}

export class CreateTodo extends Command.Service<CreateTodo>()('Todo/CreateTodo', {
  args: TodoCreateInput.fields,
  success: Todo,
  error: RequestError,
  invalidates: () => [Todos],
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;
      return (input) => client['Todo.Create'](input).pipe(catchResponseDefects);
    }),
  );
}

export class SetTodoStatus extends Command.Service<SetTodoStatus>()('Todo/SetTodoStatus', {
  args: TodoStatusInput.fields,
  success: Schema.Void,
  error: RequestError,
  mode: 'queue',
  group: ['todoId'],
  optimistic: ({ todoId, status }) => [
    Todos.patch({}, (todos) =>
      todos.map((todo) => (todo.id === todoId ? { ...todo, status } : todo)),
    ),
  ],
  invalidates: () => [Todos],
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;
      return (input) =>
        client['Todo.SetStatus'](input).pipe(
          Effect.asVoid,
          Effect.catchTag('TodoNotFound', () => Effect.void),
          withRequestPolicy,
        );
    }),
  );
}

export class DeleteTodo extends Command.Service<DeleteTodo>()('Todo/DeleteTodo', {
  args: TodoKey.fields,
  success: Schema.Void,
  error: RequestError,
  optimistic: ({ todoId }) => [
    Todos.patch({}, (todos) => todos.filter((todo) => todo.id !== todoId)),
  ],
  invalidates: () => [Todos],
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;
      return (input) =>
        client['Todo.Delete'](input).pipe(
          Effect.catchTag('TodoNotFound', () => Effect.void),
          withRequestPolicy,
        );
    }),
  );
}

export const TodoLayer = Layer.mergeAll(
  Todos.layer,
  CreateTodo.layer,
  SetTodoStatus.layer,
  DeleteTodo.layer,
);
