import { AppRpcClient } from '@cave-stack/client-runtime/app-rpc-client';
import { appRpcTestClient } from '@cave-stack/client-runtime/app-rpc-test-client';
import { openTodo, serverError } from '@cave-stack/client-runtime/modules/todo/fixtures';
import { TodoFormMessage } from '@cave-stack/client-runtime/modules/todo/todo-form-logic';
import { Effect, Layer } from 'effect';
import { Case } from 'effect/ui/testing';

import { TodoForm } from './todo-form.ts';

const CreatesLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({ 'Todo.Create': () => Effect.succeed(openTodo) }),
);
const NeverCreatesLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({ 'Todo.Create': () => Effect.never }),
);
const FailsToCreateLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({ 'Todo.Create': () => Effect.fail(serverError) }),
);

const submitTodo = [
  TodoFormMessage.UpdatedTitle({ title: openTodo.title }),
  TodoFormMessage.SubmittedForm(),
];

export const TodoFormCases = Case.make(TodoForm, {
  empty: { layer: CreatesLayer },
  invalid: { messages: [TodoFormMessage.SubmittedForm()], layer: CreatesLayer },
  submitting: { messages: submitTodo, layer: NeverCreatesLayer },
  failed: { messages: submitTodo, layer: FailsToCreateLayer },
});
