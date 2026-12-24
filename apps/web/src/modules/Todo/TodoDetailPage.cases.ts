import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import { appRpcTestClient } from '@cave-stack/client-runtime/AppRpcTestClient';
import { doneTodo, openTodo } from '@cave-stack/client-runtime/modules/Todo/Fixtures';
import { Effect, Layer } from 'effect';
import { Case } from 'effect/ui/testing';

import { TodoDetailPage } from './TodoDetailPage.ts';

const ListsOneOpenTodoLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({ 'Todo.List': () => Effect.succeed([openTodo]) }),
);

export const TodoDetailPageCases = Case.make(TodoDetailPage, {
  found: { props: { todoId: openTodo.id }, layer: ListsOneOpenTodoLayer },
  notFound: { props: { todoId: doneTodo.id }, layer: ListsOneOpenTodoLayer },
});
