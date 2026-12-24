import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import {
  Todo,
  TodoKey,
  TodoStatus,
  TodoStatusInput,
  TodoTitle,
} from '@cave-stack/contracts/modules/Todo/Schemas';
import { Array, Effect, Layer, Option, Schema } from 'effect';
import { Command, Component, Head, Router, UiSchema, UiStruct } from 'effect/ui';

import { RequestError } from '#lib/rpc/RequestError.ts';
import { withRequestPolicy } from '#lib/rpc/RequestPolicy.ts';

import { Todos } from './Queries.ts';

export const TodoFilter = Schema.Literals(['All', ...TodoStatus.literals]);
export type TodoFilter = typeof TodoFilter.Type;

export class SetTodoStatus extends Command.Service<SetTodoStatus>()('Todo/SetTodoStatus', {
  args: TodoStatusInput.fields,
  success: Schema.Void,
  error: RequestError,
  mode: 'queue',
  group: ['todoId'],
  optimistic: ({ todoId, status }) => [
    Todos.patch(
      {},
      Array.map((todo) => (todo.id === todoId ? UiStruct.evolve(todo, { status }) : todo)),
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
    Todos.patch(
      {},
      Array.filter((todo) => todo.id !== todoId),
    ),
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

export const TodoPageLayer = Layer.mergeAll(Todos.layer, SetTodoStatus.layer, DeleteTodo.layer);

export const TodoPageMessage = UiSchema.TaggedEnum({
  ClickedFilter: { filter: TodoFilter },
  RequestedStatusChangeTodoItem: { todo: Todo, status: TodoStatus },
  SucceededSetTodoStatus: {},
  FailedSetTodoStatus: { title: TodoTitle, error: RequestError },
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
  StatusChange: { title: TodoTitle, error: RequestError },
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

export const remainingTodos = (todos: ReadonlyArray<Todo>) =>
  `${Array.filter(todos, (todo) => todo.status === 'Open').length} left`;

export const matchesFilter = (filter: TodoFilter) => (todo: Todo) =>
  filter === 'All' || todo.status === filter;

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

const failSave = (maybeFailure: Option.Option<TodoPageFailure>) =>
  TodoPageDef.update(({ model }) =>
    TodoPageModel.guards.Saving(model) && model.running > 1
      ? TodoPageModel.Saving({
          maybeFailure,
          running: model.running - 1,
          maybeNext: Option.none(),
        })
      : TodoPageModel.Idle({ maybeFailure }),
  );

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
