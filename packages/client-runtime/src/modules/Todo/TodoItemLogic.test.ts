import { InternalServerError } from '@cave-stack/contracts/lib/Errors';
import { TodoNotFound } from '@cave-stack/contracts/modules/Todo/Errors';
import { TodoId } from '@cave-stack/contracts/modules/Todo/Schemas';
import { assert, describe, it } from '@effect/vitest';
import { Effect, Layer } from 'effect';
import { Query } from 'effect/ui';
import { Story } from 'effect/ui/testing';

import { AppRpcClient } from '../../AppRpcClient.ts';
import { appRpcTestClient } from '../../AppRpcTestClient.ts';
import { openTodo } from './Fixtures.ts';
import { SetTodoStatus, TodoItemEvents, TodoItemLogic, TodoItemMessage } from './TodoItemLogic.ts';

const errorId = '0193a1b2-0000-7000-8000-0000000000ff';

describe('TodoItemLogic', () => {
  it.effect('sets the status asked for and keeps a failure until the next try', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoItemLogic, { todo: openTodo });
      s.send(TodoItemMessage.RequestedSetStatus({ status: 'done' })).expectExact(SetTodoStatus);
      assert.deepStrictEqual(s.pending[0]?.command.args, { todoId: openTodo.id, status: 'done' });
      s.fail(SetTodoStatus, new InternalServerError({ errorId }));
      assert.strictEqual(s.model._tag, 'Failed');
      s.send(TodoItemMessage.RequestedSetStatus({ status: 'done' })).expectExact(SetTodoStatus);
      assert.strictEqual(s.model._tag, 'Idle');
      s.resolve(SetTodoStatus, undefined);
      assert.strictEqual(s.model._tag, 'Idle');
    }),
  );

  it.effect('leaves deleting to its list', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoItemLogic, { todo: openTodo });
      s.send(TodoItemMessage.RequestedDelete())
        .expectNone()
        .emitted(TodoItemEvents.RequestedDelete());
    }),
  );
});

const missing = TodoId.make('00000000-0000-4000-8000-000000000000');

const over = (backend: Layer.Layer<AppRpcClient>) =>
  Layer.mergeAll(SetTodoStatus.layer).pipe(
    Layer.provide(backend),
    Layer.provideMerge(Query.layer()),
  );

it.effect('treats a status change on a deleted todo as done', () =>
  SetTodoStatus.make({ todoId: missing, status: 'done' }).effect.pipe(
    Effect.map((result) => assert.isUndefined(result)),
    Effect.provide(
      over(
        Layer.effect(
          AppRpcClient,
          appRpcTestClient({
            'Todo.SetStatus': ({ todoId }) => Effect.fail(new TodoNotFound({ todoId })),
          }),
        ),
      ),
    ),
  ),
);
