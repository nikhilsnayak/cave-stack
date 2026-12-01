import { Todo } from '@cave-stack/contracts/modules/Todo';
import { Command, Component, UiSchema } from '@effect/ui';
import { Schema } from 'effect';

import { RequestError } from '#internal/AppRpcClient.ts';

import { DeleteTodo, SetTodoStatus } from './Todos.ts';

export const TodoItemMessage = UiSchema.TaggedEnum({
  ToggledDone: { checked: Schema.Boolean },
  SucceededSetTodoStatus: {},
  FailedSetTodoStatus: { error: RequestError },
  RequestedDelete: {},
  SucceededDeleteTodo: {},
  FailedDeleteTodo: { error: RequestError },
});

const TodoItemModel = UiSchema.TaggedEnum({
  Idle: {},
  Deleting: {},
  Failed: { error: RequestError },
});

export const TodoItemLogic = Component.define({
  name: 'TodoItem',
  props: Schema.Struct({ todo: Todo }),
  model: TodoItemModel,
  message: TodoItemMessage,
  restore: (model) => (model._tag === 'Deleting' ? TodoItemModel.Idle() : model),
}).logic({
  init: () => TodoItemModel.Idle(),
  update: {
    ToggledDone: ($, { checked }) =>
      $.model._tag === 'Deleting'
        ? $.model
        : $.set(TodoItemModel.Idle()).run(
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
    FailedSetTodoStatus: ($, { error }) =>
      $.model._tag === 'Deleting' ? $.model : TodoItemModel.Failed({ error }),
    RequestedDelete: ($) =>
      $.model._tag === 'Deleting'
        ? $.model
        : $.set(TodoItemModel.Deleting()).run(
            DeleteTodo.make({ todoId: $.props.todo.id }).pipe(
              Command.afterRefetch('Infinity'),
              Command.match({
                onSuccess: () => TodoItemMessage.SucceededDeleteTodo(),
                onFailure: (error) => TodoItemMessage.FailedDeleteTodo({ error }),
              }),
            ),
          ),
    SucceededDeleteTodo: () => TodoItemModel.Idle(),
    FailedDeleteTodo: (_, { error }) => TodoItemModel.Failed({ error }),
  },
});
