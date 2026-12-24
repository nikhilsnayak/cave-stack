import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import { appRpcTestClient } from '@cave-stack/client-runtime/AppRpcTestClient';
import { serverError } from '@cave-stack/client-runtime/modules/Todo/Fixtures';
import { Effect, Layer } from 'effect';
import { Case } from 'effect/ui/testing';

import { TodoLoadState } from './TodoLoadState.ts';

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
