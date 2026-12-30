import { appRpcTarget } from '@cave-stack/client-runtime/app-rpc-client';
import { OpenTodosLimitReached, TodoNotFound } from '@cave-stack/contracts/modules/todo/errors';
import { Todo, TodoStatus, TodoTitle } from '@cave-stack/contracts/modules/todo/schemas';
import { Array, Layer, Option, Schema } from 'effect';
import { Command, Component, Head, Router, UiRpc, UiSchema, UiStruct } from 'effect/ui';

import { RequestError } from '#lib/rpc/request-error.ts';

import { Todos } from './queries.ts';

export const TodoFilter = Schema.Literals(['All', ...TodoStatus.literals]);
export type TodoFilter = typeof TodoFilter.Type;

export class SetTodoStatus extends UiRpc.CommandService<SetTodoStatus>()('Todo/SetTodoStatus', {
  ...appRpcTarget,
  tag: 'Todo.SetStatus',
  mode: 'queue',
  runGroup: ['todoId'],
  optimistic: ({ todoId, status }) => [
    Todos.patch(
      {},
      Array.map((todo) => (todo.id === todoId ? UiStruct.evolve(todo, { status }) : todo)),
    ),
  ],
  invalidates: () => [Todos],
}) {}

export class DeleteTodo extends UiRpc.CommandService<DeleteTodo>()('Todo/DeleteTodo', {
  ...appRpcTarget,
  tag: 'Todo.Delete',
  optimistic: ({ todoId }) => [
    Todos.patch(
      {},
      Array.filter((todo) => todo.id !== todoId),
    ),
  ],
  invalidates: () => [Todos],
}) {}

export const TodoPageLayer = Layer.mergeAll(Todos.layer, SetTodoStatus.layer, DeleteTodo.layer);

const SetTodoStatusError = Schema.Union([RequestError, TodoNotFound, OpenTodosLimitReached]);

export const TodoPageMessage = UiSchema.TaggedEnum({
  ClickedFilter: { filter: TodoFilter },
  RequestedStatusChangeTodoItem: { todo: Todo, status: TodoStatus },
  SucceededSetTodoStatus: {},
  FailedSetTodoStatus: { title: TodoTitle, error: SetTodoStatusError },
  RequestedDeleteTodoItem: { todo: Todo },
  SucceededDeleteTodo: {},
  FailedDeleteTodo: { title: TodoTitle, error: RequestError },
  StartedSaveTodoForm: {},
  SucceededSaveTodoForm: {},
  FailedSaveTodoForm: {},
  BlockedNavigation: { attempt: Router.Attempt },
});
export type TodoPageMessage = typeof TodoPageMessage.Type;

export const TodoPageEvents = UiSchema.TaggedEnum({
  RequestedFilterChange: { filter: TodoFilter },
});
export type TodoPageEvents = typeof TodoPageEvents.Type;

export const TodoPageFailure = UiSchema.TaggedEnum({
  StatusChange: { title: TodoTitle, error: SetTodoStatusError },
  Delete: { title: TodoTitle, error: RequestError },
});
export type TodoPageFailure = typeof TodoPageFailure.Type;

export const TodoPageModel = UiSchema.TaggedEnum({
  Idle: { maybeFailure: Schema.Option(TodoPageFailure) },
  Saving: {
    maybeFailure: Schema.Option(TodoPageFailure),
    running: Schema.Int,
    maybeNext: Schema.Option(Router.Attempt),
  },
});
export type TodoPageModel = typeof TodoPageModel.Type;

export function remainingTodos(todos: ReadonlyArray<Todo>) {
  return `${Array.filter(todos, (todo) => todo.status === 'Open').length} left`;
}

export function matchesFilter(filter: TodoFilter) {
  return (todo: Todo) => filter === 'All' || todo.status === filter;
}

export const emptyListMessages: Record<TodoFilter, string> = {
  All: 'Nothing to do. Add a todo above.',
  Open: 'Nothing left to do.',
  Done: 'Nothing done yet.',
};

const TodoPageDef = Component.define({
  name: 'TodoPage',
  props: Schema.Struct({ filter: TodoFilter }),
  model: TodoPageModel,
  message: TodoPageMessage,
  events: TodoPageEvents,
  queries: { todos: { query: Todos, args: () => ({}) } },
  restore: ({ maybeFailure }) => TodoPageModel.Idle({ maybeFailure }),
});

const startSave = TodoPageDef.update(($) =>
  TodoPageModel.guards.Saving($.model)
    ? $.set(
        UiStruct.evolve($.model, {
          maybeFailure: Option.none(),
          running: (running) => running + 1,
        }),
      )
    : $.set(
        TodoPageModel.Saving({
          maybeFailure: Option.none(),
          running: 1,
          maybeNext: Option.none(),
        }),
      ),
);

const succeedSave = TodoPageDef.update(($) => {
  const { model } = $;
  if (!TodoPageModel.guards.Saving(model)) {
    return model;
  }
  return model.running > 1
    ? UiStruct.evolve(model, { running: (running) => running - 1 })
    : $.set(TodoPageModel.Idle({ maybeFailure: model.maybeFailure })).run(
        ...model.maybeNext.pipe(
          Option.toArray,
          Array.map((attempt) => Router.Retry.make({ attempt }).pipe(Command.asNoop)),
        ),
      );
});

function failSave(maybeFailure: Option.Option<TodoPageFailure>) {
  return TodoPageDef.update(({ model }) =>
    TodoPageModel.guards.Saving(model) && model.running > 1
      ? TodoPageModel.Saving({
          maybeFailure,
          running: model.running - 1,
          maybeNext: Option.none(),
        })
      : TodoPageModel.Idle({ maybeFailure }),
  );
}

export const TodoPageLogic = TodoPageDef.logic({
  init: () => TodoPageModel.Idle({ maybeFailure: Option.none() }),
  update: {
    ClickedFilter: ($, { filter }) => $.emit(TodoPageEvents.RequestedFilterChange({ filter })),

    RequestedStatusChangeTodoItem: ($, { todo, status }) =>
      $.combine(startSave).run(
        SetTodoStatus.make({ todoId: todo.id, status }).pipe(
          Command.match({
            onSuccess: () => TodoPageMessage.SucceededSetTodoStatus(),
            onFailure: (error) => TodoPageMessage.FailedSetTodoStatus({ title: todo.title, error }),
          }),
        ),
      ),

    SucceededSetTodoStatus: succeedSave,

    FailedSetTodoStatus: ($, { title, error }) =>
      $.combine(failSave(Option.some(TodoPageFailure.StatusChange({ title, error })))),

    RequestedDeleteTodoItem: ($, { todo }) =>
      $.combine(startSave).run(
        DeleteTodo.make({ todoId: todo.id }).pipe(
          Command.match({
            onSuccess: () => TodoPageMessage.SucceededDeleteTodo(),
            onFailure: (error) => TodoPageMessage.FailedDeleteTodo({ title: todo.title, error }),
          }),
        ),
      ),

    SucceededDeleteTodo: succeedSave,

    FailedDeleteTodo: ($, { title, error }) =>
      $.combine(failSave(Option.some(TodoPageFailure.Delete({ title, error })))),

    StartedSaveTodoForm: startSave,

    SucceededSaveTodoForm: succeedSave,

    FailedSaveTodoForm: ($) => $.combine(failSave($.model.maybeFailure)),

    BlockedNavigation: ({ model }, { attempt }) =>
      TodoPageModel.guards.Saving(model)
        ? UiStruct.evolve(model, { maybeNext: Option.some(attempt) })
        : model,
  },
  subscriptions: ({ model }) => [
    TodoPageModel.guards.Saving(model) &&
      Router.blocked('TodoPage', (attempt) => TodoPageMessage.BlockedNavigation({ attempt })),
  ],
  head: () => [Head.title('Todos')],
});
