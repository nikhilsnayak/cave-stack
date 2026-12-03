import { Todo, TodoTitle } from '@cave-stack/contracts/modules/Todo/Schemas';
import { Command, Component, Head, UiSchema } from 'effect/ui';

import { RequestError } from '#lib/rpc/RequestError.ts';

import { DeleteTodo, Todos } from './Todos.ts';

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
