import { InternalServerError } from '@cave-stack/contracts/lib/Errors';
import { TodoNotFound } from '@cave-stack/contracts/modules/Todo/Errors';
import { TodoId } from '@cave-stack/contracts/modules/Todo/Schemas';
import { assert, describe, it } from '@effect/vitest';
import { Effect, Layer } from 'effect';
import { Query } from 'effect/ui';
import { Story } from 'effect/ui/testing';

import { AppRpcClient } from '../../AppRpcClient.ts';
import { appRpcTestClient } from '../../AppRpcTestClient.ts';
import { doneTodo, openTodo } from './Fixtures.ts';
import { Todos } from './Queries.ts';
import {
  DeleteTodo,
  RefetchTodos,
  remainingTodos,
  TodoPageLogic,
  TodoPageMessage,
  TodoPageModel,
} from './TodoPageLogic.ts';

const errorId = '0193a1b2-0000-7000-8000-0000000000ff';

describe('TodoPageLogic', () => {
  it.effect('deletes a todo and remembers which one failed', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoPageLogic, {});
      s.loaded('todos', [openTodo, doneTodo])
        .send(TodoPageMessage.RequestedDeleteTodoItem({ todo: openTodo }))
        .expectExact(DeleteTodo);
      assert.deepStrictEqual(s.pending[0]?.command.args, { todoId: openTodo.id });
      s.fail(DeleteTodo, new InternalServerError({ errorId }));
      assert.deepStrictEqual(
        s.model,
        TodoPageModel.FailedDelete({
          title: openTodo.title,
          error: new InternalServerError({ errorId }),
        }),
      );
      s.send(TodoPageMessage.RequestedDeleteTodoItem({ todo: doneTodo })).expectExact(DeleteTodo);
      assert.strictEqual(s.model._tag, 'Idle');
      s.resolve(DeleteTodo, undefined);
      assert.strictEqual(s.model._tag, 'Idle');
    }),
  );

  it('hides the todo being deleted until the delete settles', () => {
    const { optimistic } = DeleteTodo.make({ todoId: openTodo.id });
    assert.deepStrictEqual(Query.applyPatches(optimistic, Todos, {}, [openTodo, doneTodo]), [
      doneTodo,
    ]);
  });

  it.effect('refetches the list on retry', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoPageLogic, {});
      s.loadFailed('todos', new InternalServerError({ errorId }))
        .send(TodoPageMessage.RequestedRetry())
        .expectExact(RefetchTodos)
        .resolve(RefetchTodos, undefined);
    }),
  );

  it('counts only the open todos', () => {
    assert.strictEqual(remainingTodos([openTodo, doneTodo]), '1 left');
    assert.strictEqual(remainingTodos([]), '0 left');
  });
});

const missing = TodoId.make('00000000-0000-4000-8000-000000000000');

const over = (backend: Layer.Layer<AppRpcClient>) =>
  DeleteTodo.layer.pipe(Layer.provide(backend), Layer.provideMerge(Query.layer()));

it.effect('treats deleting a deleted todo as done', () =>
  DeleteTodo.make({ todoId: missing }).effect.pipe(
    Effect.map((result) => assert.isUndefined(result)),
    Effect.provide(
      over(
        Layer.effect(
          AppRpcClient,
          appRpcTestClient({
            'Todo.Delete': ({ todoId }) => Effect.fail(new TodoNotFound({ todoId })),
          }),
        ),
      ),
    ),
  ),
);
