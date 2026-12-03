import { Todo, TodoKey, TodoTitle } from '@cave-stack/contracts/modules/Todo/Schemas';
import { Cause, Effect, Layer, Option, Schema } from 'effect';
import { Command, Component, Head, UiSchema } from 'effect/ui';

import { RequestError, requestErrorMessage } from '#lib/rpc/RequestError.ts';
import { withRequestPolicy } from '#lib/rpc/RequestPolicy.ts';

import { AppRpcClient } from '../../AppRpcClient.ts';
import { Todos } from './Queries.ts';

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

export const TodoPageLayer = Layer.mergeAll(Todos.layer, DeleteTodo.layer);

export const TodoPageMessage = UiSchema.TaggedEnum({
  RequestedRetry: {},
  RequestedDeleteTodoItem: { todo: Todo },
  SucceededDeleteTodo: {},
  FailedDeleteTodo: { title: TodoTitle, error: RequestError },
});
export type TodoPageMessage = typeof TodoPageMessage.Type;

export const TodoPageModel = UiSchema.TaggedEnum({
  Idle: {},
  FailedDelete: { title: TodoTitle, error: RequestError },
});
export type TodoPageModel = typeof TodoPageModel.Type;

export const RefetchTodos = Command.make('Todo/RefetchTodos', { args: {} }, () =>
  Todos.invalidate(),
);

export const remainingTodos = (todos: ReadonlyArray<Todo>) =>
  `${todos.filter((todo) => todo.status === 'open').length} left`;

export const loadFailureMessage = (cause: Cause.Cause<RequestError>) =>
  Option.match(Cause.findErrorOption(cause), {
    onNone: () => "Your todos couldn't be loaded.",
    onSome: requestErrorMessage,
  });

export const TodoPageLogic = Component.define({
  name: 'TodoPage',
  model: TodoPageModel,
  message: TodoPageMessage,
  queries: { todos: { query: Todos, args: () => ({}) } },
}).logic({
  init: () => TodoPageModel.Idle(),
  update: {
    RequestedRetry: ($) => $.run(RefetchTodos.make({}).pipe(Command.asNoop)),
    RequestedDeleteTodoItem: ($, { todo }) =>
      $.set(TodoPageModel.Idle()).run(
        DeleteTodo.make({ todoId: todo.id }).pipe(
          Command.match({
            onSuccess: () => TodoPageMessage.SucceededDeleteTodo(),
            onFailure: (error) => TodoPageMessage.FailedDeleteTodo({ title: todo.title, error }),
          }),
        ),
      ),
    SucceededDeleteTodo: ($) => $.model,
    FailedDeleteTodo: (_, { title, error }) => TodoPageModel.FailedDelete({ title, error }),
  },
  head: () => [Head.title('Todos')],
});
