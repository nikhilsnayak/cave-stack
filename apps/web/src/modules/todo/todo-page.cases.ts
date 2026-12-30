import { AppRpcClient } from '@cave-stack/client-runtime/app-rpc-client';
import { appRpcTestClient } from '@cave-stack/client-runtime/app-rpc-test-client';
import { doneTodo, openTodo, serverError } from '@cave-stack/client-runtime/modules/todo/fixtures';
import {
  TodoPageFailure,
  TodoPageModel,
} from '@cave-stack/client-runtime/modules/todo/todo-page-logic';
import { OpenTodosLimitReached, TodoNotFound } from '@cave-stack/contracts/modules/todo/errors';
import { AppRoute } from '@cave-stack/web/routes';
import { Effect, Layer, Option } from 'effect';
import { Component, Router } from 'effect/ui';
import { Case } from 'effect/ui/testing';

import { TodoPage } from './todo-page.ts';

const ListsTodosLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({ 'Todo.List': () => Effect.succeed([openTodo, doneTodo]) }),
);
const ListsOneOpenTodoLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({ 'Todo.List': () => Effect.succeed([openTodo]) }),
);
const ListsNothingLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({ 'Todo.List': () => Effect.succeed([]) }),
);

const [, Load] = Router.Attempt.members;

export const TodoPageCases = Case.make(
  TodoPage.pipe(Component.provide(Router.memory({ routes: AppRoute }))),
  {
    empty: { props: { filter: 'All' }, layer: ListsNothingLayer },
    loaded: { props: { filter: 'All' }, layer: ListsTodosLayer },
    filtered: { props: { filter: 'Done' }, layer: ListsTodosLayer },
    filteredEmpty: { props: { filter: 'Done' }, layer: ListsOneOpenTodoLayer },
    leaving: {
      props: { filter: 'All' },
      model: TodoPageModel.Saving({
        maybeFailure: Option.none(),
        running: 1,
        maybeNext: Option.some(Load.make({ href: AppRoute.Todo.href() })),
      }),
      layer: ListsTodosLayer,
    },
    statusChangeFailed: {
      props: { filter: 'All' },
      model: TodoPageModel.Idle({
        maybeFailure: Option.some(
          TodoPageFailure.StatusChange({ title: openTodo.title, error: serverError }),
        ),
      }),
      layer: ListsTodosLayer,
    },
    statusChangeOnDeletedTodo: {
      props: { filter: 'All' },
      model: TodoPageModel.Idle({
        maybeFailure: Option.some(
          TodoPageFailure.StatusChange({
            title: openTodo.title,
            error: TodoNotFound.make({ todoId: openTodo.id }),
          }),
        ),
      }),
      layer: ListsNothingLayer,
    },
    reopenedOverTheLimit: {
      props: { filter: 'All' },
      model: TodoPageModel.Idle({
        maybeFailure: Option.some(
          TodoPageFailure.StatusChange({
            title: doneTodo.title,
            error: OpenTodosLimitReached.make({}),
          }),
        ),
      }),
      layer: ListsTodosLayer,
    },
    deleteFailed: {
      props: { filter: 'All' },
      model: TodoPageModel.Idle({
        maybeFailure: Option.some(
          TodoPageFailure.Delete({ title: openTodo.title, error: serverError }),
        ),
      }),
      layer: ListsTodosLayer,
    },
  },
);
