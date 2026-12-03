import { Todo } from '@cave-stack/contracts/modules/Todo/Schemas';
import { Schema } from 'effect';
import { Command, Component, UiSchema } from 'effect/ui';

import { RequestError } from '#lib/rpc/RequestError.ts';

import { SetTodoStatus } from './Todos.ts';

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
