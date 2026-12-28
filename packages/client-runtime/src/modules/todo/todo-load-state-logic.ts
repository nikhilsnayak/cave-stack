import { Cause, Option, Schema } from 'effect';
import { Command, Component, UiSchema } from 'effect/ui';

import { type RequestError, requestErrorMessage } from '#lib/rpc/request-error.ts';

import { Todos } from './queries.ts';

export const RefetchTodos = Command.make('Todo/RefetchTodos', { args: {} }, () =>
  Todos.invalidate(),
);

export const TodoLoadStateMessage = UiSchema.TaggedEnum({
  ClickedRetry: {},
});
export type TodoLoadStateMessage = typeof TodoLoadStateMessage.Type;

export function loadFailureMessage(cause: Cause.Cause<RequestError>) {
  return cause.pipe(
    Cause.findErrorOption,
    Option.match({
      onNone: () => "Your todos couldn't be loaded.",
      onSome: requestErrorMessage,
    }),
  );
}

export const TodoLoadStateLogic = Component.define({
  name: 'TodoLoadState',
  model: Schema.Null,
  message: TodoLoadStateMessage,
  queries: { todos: { query: Todos, args: () => ({}) } },
}).logic({
  init: () => null,
  update: {
    ClickedRetry: ($) => $.run(RefetchTodos.make({}).pipe(Command.asNoop)),
  },
});
