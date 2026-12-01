import type { Todo } from '@cave-stack/contracts/modules/Todo';
import { Command, Component, Head, UiSchema } from '@effect/ui';
import { Effect, Schema } from 'effect';

import { Todos } from './Todos.ts';

export const TodoPageMessage = UiSchema.TaggedEnum({
  RequestedRetry: {},
});

export const RefetchTodos = Command.make('RefetchTodos', { args: {} }, () =>
  Todos.invalidate().pipe(Effect.as(Component.noop)),
);

export const remainingTodos = (todos: ReadonlyArray<Todo>) =>
  `${todos.filter((todo) => todo.status === 'open').length} left`;

export const TodoPageLogic = Component.define({
  name: 'TodoPage',
  model: Schema.Null,
  message: TodoPageMessage,
  queries: { todos: { query: Todos, args: () => ({}) } },
}).logic({
  init: () => null,
  update: {
    RequestedRetry: ($) => $.run(RefetchTodos.make({})),
  },
  head: () => [Head.title('Todos')],
});
