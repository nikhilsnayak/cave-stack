import { AppRpcClient } from '@cave-stack/client-runtime/app-rpc-client';
import { appRpcTestClient } from '@cave-stack/client-runtime/app-rpc-test-client';
import { doneTodo, openTodo } from '@cave-stack/client-runtime/modules/todo/fixtures';
import { Effect, Layer } from 'effect';
import { Case } from 'effect/ui/testing';

import { TodoDetailPage } from './todo-detail-page.ts';

const ListsOneOpenTodoLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({ 'Todo.List': () => Effect.succeed([openTodo]) }),
);

export const TodoDetailPageCases = Case.make(TodoDetailPage, {
  found: { props: { todoId: openTodo.id }, layer: ListsOneOpenTodoLayer },
  notFound: { props: { todoId: doneTodo.id }, layer: ListsOneOpenTodoLayer },
});
