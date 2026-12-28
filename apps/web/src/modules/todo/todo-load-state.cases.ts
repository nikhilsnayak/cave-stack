import { AppRpcClient } from '@cave-stack/client-runtime/app-rpc-client';
import { appRpcTestClient } from '@cave-stack/client-runtime/app-rpc-test-client';
import { serverError } from '@cave-stack/client-runtime/modules/todo/fixtures';
import { Effect, Layer } from 'effect';
import { Case } from 'effect/ui/testing';

import { TodoLoadState } from './todo-load-state.ts';

const NeverListsLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({ 'Todo.List': () => Effect.never }),
);
const FailsToListLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({ 'Todo.List': () => Effect.fail(serverError) }),
);

export const TodoLoadStateCases = Case.make(TodoLoadState, {
  loading: { layer: NeverListsLayer },
  loadFailed: { layer: FailsToListLayer },
});
