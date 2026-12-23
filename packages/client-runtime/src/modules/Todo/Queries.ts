import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import { Todo } from '@cave-stack/contracts/modules/Todo/Schemas';
import { Effect, Schema } from 'effect';
import { Query } from 'effect/ui';

import { RequestError } from '#lib/rpc/RequestError.ts';
import { withRequestPolicy } from '#lib/rpc/RequestPolicy.ts';

export class Todos extends Query.Service<Todos>()('Todo/Todos', {
  args: {},
  staleTime: '30 seconds',
  success: Schema.Array(Todo),
  error: RequestError,
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;

      return () => client['Todo.List']().pipe(withRequestPolicy);
    }),
  );
}
