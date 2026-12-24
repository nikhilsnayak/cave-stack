import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import { appRpcTestClient } from '@cave-stack/client-runtime/AppRpcTestClient';
import { openTodo, serverError } from '@cave-stack/client-runtime/modules/Todo/Fixtures';
import { TodoFormMessage } from '@cave-stack/client-runtime/modules/Todo/TodoFormLogic';
import { Effect, Layer } from 'effect';
import { Case } from 'effect/ui/testing';

import { TodoForm } from './TodoForm.ts';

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
