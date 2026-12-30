import { appRpcTarget } from '@cave-stack/client-runtime/app-rpc-client';
import { UiRpc } from 'effect/ui';

export class Todos extends UiRpc.QueryService<Todos>()('Todo/Todos', {
  ...appRpcTarget,
  tag: 'Todo.List',
  staleTime: '30 seconds',
}) {}
