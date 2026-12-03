import { Todo, TodoStatusInput } from '@cave-stack/contracts/modules/Todo/Schemas';
import { Effect, Schema } from 'effect';
import { Command, Component, UiSchema } from 'effect/ui';

import { RequestError } from '#lib/rpc/RequestError.ts';
import { withRequestPolicy } from '#lib/rpc/RequestPolicy.ts';

import { AppRpcClient } from '../../AppRpcClient.ts';
import { Todos } from './Queries.ts';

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

export const TodoItemLayer = SetTodoStatus.layer;

export const TodoItemMessage = UiSchema.TaggedEnum({
  ToggledDone: { checked: Schema.Boolean },
  SucceededSetTodoStatus: {},
  FailedSetTodoStatus: { error: RequestError },
  RequestedDelete: {},
});
export type TodoItemMessage = typeof TodoItemMessage.Type;

export const TodoItemEvents = UiSchema.TaggedEnum({
  RequestedDelete: {},
});
export type TodoItemEvents = typeof TodoItemEvents.Type;

const TodoItemModel = UiSchema.TaggedEnum({
  Idle: {},
  Failed: { error: RequestError },
});
type TodoItemModel = typeof TodoItemModel.Type;

export const TodoItemLogic = Component.define({
  name: 'TodoItem',
  props: Schema.Struct({ todo: Todo }),
  model: TodoItemModel,
  message: TodoItemMessage,
  events: TodoItemEvents,
}).logic({
  init: () => TodoItemModel.Idle(),
  update: {
    ToggledDone: ($, { checked }) =>
      $.set(TodoItemModel.Idle()).run(
        SetTodoStatus.make({
          todoId: $.props.todo.id,
          status: checked ? 'done' : 'open',
        }).pipe(
          Command.match({
            onSuccess: () => TodoItemMessage.SucceededSetTodoStatus(),
            onFailure: (error) => TodoItemMessage.FailedSetTodoStatus({ error }),
          }),
        ),
      ),
    SucceededSetTodoStatus: ($) => $.model,
    FailedSetTodoStatus: (_, { error }) => TodoItemModel.Failed({ error }),
    RequestedDelete: ($) => $.emit(TodoItemEvents.RequestedDelete()),
  },
});
