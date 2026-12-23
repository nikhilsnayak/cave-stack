import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import { appRpcTestClient } from '@cave-stack/client-runtime/AppRpcTestClient';
import { InternalServerError } from '@cave-stack/contracts/lib/Errors';
import { TodoNotFound } from '@cave-stack/contracts/modules/Todo/Errors';
import { TodoId } from '@cave-stack/contracts/modules/Todo/Schemas';
import { assert, layer } from '@effect/vitest';
import { Effect, Layer } from 'effect';
import { Query } from 'effect/ui';
import { Story } from 'effect/ui/testing';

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

const missing = TodoId.make('00000000-0000-4000-8000-000000000000');

const MissingTodoBackendLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({
    'Todo.Delete': ({ todoId }) => Effect.fail(TodoNotFound.make({ todoId })),
  }),
);

layer(
  DeleteTodo.layer.pipe(Layer.provide(MissingTodoBackendLayer), Layer.provideMerge(Query.layer())),
)('TodoPageLogic', (it) => {
  it.effect('deletes a todo and remembers which one failed', () =>
    Effect.gen(function* () {
      const story = yield* Story.make(TodoPageLogic, {});
      story
        .loaded('todos', [openTodo, doneTodo])
        .send(TodoPageMessage.RequestedDeleteTodoItem({ todo: openTodo }))
        .expectExact(DeleteTodo);
      assert.deepStrictEqual(story.pending[0]?.command.args, { todoId: openTodo.id });
      story.fail(DeleteTodo, InternalServerError.make({ errorId }));
      assert.deepStrictEqual(
        story.model,
        TodoPageModel.Failed({
          title: openTodo.title,
          error: InternalServerError.make({ errorId }),
        }),
      );
      story
        .send(TodoPageMessage.RequestedDeleteTodoItem({ todo: doneTodo }))
        .expectExact(DeleteTodo);
      assert.strictEqual(story.model._tag, 'Idle');
      story.resolve(DeleteTodo, undefined);
      assert.strictEqual(story.model._tag, 'Idle');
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
      const story = yield* Story.make(TodoPageLogic, {});
      story
        .loadFailed('todos', InternalServerError.make({ errorId }))
        .send(TodoPageMessage.ClickedRetry())
        .expectExact(RefetchTodos)
        .resolve(RefetchTodos, undefined);
    }),
  );

  it('counts only the open todos', () => {
    assert.strictEqual(remainingTodos([openTodo, doneTodo]), '1 left');
    assert.strictEqual(remainingTodos([]), '0 left');
  });

  it.effect('treats deleting a deleted todo as done', () =>
    Effect.gen(function* () {
      const result = yield* DeleteTodo.make({ todoId: missing }).effect;
      assert.isUndefined(result);
    }),
  );
});
