import { AppRpcClient } from '@cave-stack/client-runtime/app-rpc-client';
import { Todo } from '@cave-stack/contracts/modules/todo/schemas';
import { Effect, Schema } from 'effect';
import { Query } from 'effect/ui';

import { RequestError } from '#lib/rpc/request-error.ts';

export class Todos extends Query.Service<Todos>()('Todo/Todos', {
  args: {},
  staleTime: '30 seconds',
  success: Schema.Array(Todo),
  error: RequestError,
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;

      return () => client['Todo.List']();
    }),
  );
}
