import { Todo, TodoStatus } from '@cave-stack/contracts/modules/Todo/Schemas';
import { Schema } from 'effect';
import { Component, UiSchema } from 'effect/ui';

export const TodoItemMessage = UiSchema.TaggedEnum({
  ToggledDoneCheckbox: { status: TodoStatus },
  ClickedDelete: {},
});
export type TodoItemMessage = typeof TodoItemMessage.Type;

export const TodoItemEvents = UiSchema.TaggedEnum({
  RequestedStatusChange: { status: TodoStatus },
  RequestedDelete: {},
});
export type TodoItemEvents = typeof TodoItemEvents.Type;

export const TodoItemLogic = Component.define({
  name: 'TodoItem',
  props: Schema.Struct({ todo: Todo }),
  model: Schema.Null,
  message: TodoItemMessage,
  events: TodoItemEvents,
}).logic({
  init: () => null,
  update: {
    ToggledDoneCheckbox: ($, { status }) =>
      $.emit(TodoItemEvents.RequestedStatusChange({ status })),

    ClickedDelete: ($) => $.emit(TodoItemEvents.RequestedDelete()),
  },
});
