import { AppRpcClient } from '@cave-stack/client-runtime/app-rpc-client';
import { appRpcTestClient } from '@cave-stack/client-runtime/app-rpc-test-client';
import { TodoNotFound } from '@cave-stack/contracts/modules/todo/errors';
import { TodoId } from '@cave-stack/contracts/modules/todo/schemas';
import { assert, layer } from '@effect/vitest';
import { Array, Effect, Layer, Option } from 'effect';
import { Query, Router } from 'effect/ui';
import { Story } from 'effect/ui/testing';

import { doneTodo, openTodo, serverError } from './fixtures.ts';
import { Todos } from './queries.ts';
import {
  DeleteTodo,
  matchesFilter,
  remainingTodos,
  SetTodoStatus,
  TodoPageFailure,
  TodoPageLogic,
  TodoPageMessage,
  TodoPageModel,
} from './todo-page-logic.ts';

const missing = TodoId.make('00000000-0000-4000-8000-000000000000');

const MissingTodoBackendLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({
    'Todo.SetStatus': ({ todoId }) => Effect.fail(TodoNotFound.make({ todoId })),
    'Todo.Delete': ({ todoId }) => Effect.fail(TodoNotFound.make({ todoId })),
  }),
);

layer(
  Layer.mergeAll(SetTodoStatus.layer, DeleteTodo.layer).pipe(
    Layer.provide(MissingTodoBackendLayer),
    Layer.provideMerge(Query.layer()),
  ),
)('TodoPageLogic', (it) => {
  it.effect('changes a status and remembers which todo failed until the next try', () =>
    Effect.gen(function* () {
      const story = yield* Story.make(TodoPageLogic, { filter: 'All' });
      const markDone = TodoPageMessage.RequestedStatusChangeTodoItem({
        todo: openTodo,
        status: 'Done',
      });
      story.loaded('todos', [openTodo, doneTodo]).send(markDone).expectExact(SetTodoStatus);
      assert.deepStrictEqual(story.pending[0]?.command.args, {
        todoId: openTodo.id,
        status: 'Done',
      });
      story.fail(SetTodoStatus, serverError);
      assert.deepStrictEqual(
        story.model,
        TodoPageModel.Idle({
          maybeFailure: Option.some(
            TodoPageFailure.StatusChange({ title: openTodo.title, error: serverError }),
          ),
        }),
      );
      story.send(markDone).expectExact(SetTodoStatus).resolve(SetTodoStatus, undefined);
      assert.deepStrictEqual(story.model, TodoPageModel.Idle({ maybeFailure: Option.none() }));
    }),
  );

  it.effect('deletes a todo and remembers which one failed', () =>
    Effect.gen(function* () {
      const story = yield* Story.make(TodoPageLogic, { filter: 'All' });
      story
        .loaded('todos', [openTodo, doneTodo])
        .send(TodoPageMessage.RequestedDeleteTodoItem({ todo: openTodo }))
        .expectExact(DeleteTodo);
      assert.deepStrictEqual(story.pending[0]?.command.args, { todoId: openTodo.id });
      story.fail(DeleteTodo, serverError);
      assert.deepStrictEqual(
        story.model,
        TodoPageModel.Idle({
          maybeFailure: Option.some(
            TodoPageFailure.Delete({ title: openTodo.title, error: serverError }),
          ),
        }),
      );
      story
        .send(TodoPageMessage.RequestedDeleteTodoItem({ todo: doneTodo }))
        .expectExact(DeleteTodo)
        .resolve(DeleteTodo, undefined);
      assert.deepStrictEqual(story.model, TodoPageModel.Idle({ maybeFailure: Option.none() }));
    }),
  );

  it.effect('leaves only after the last save finishes', () =>
    Effect.gen(function* () {
      const story = yield* Story.make(TodoPageLogic, { filter: 'All' });
      const [, Load] = Router.Attempt.members;
      const attempt = Load.make({ href: '/elsewhere' });
      story
        .loaded('todos', [openTodo, doneTodo])
        .send(TodoPageMessage.RequestedStatusChangeTodoItem({ todo: openTodo, status: 'Done' }))
        .keepPending(SetTodoStatus)
        .send(TodoPageMessage.RequestedDeleteTodoItem({ todo: doneTodo }))
        .keepPending(SetTodoStatus)
        .keepPending(DeleteTodo)
        .send(TodoPageMessage.BlockedNavigation({ attempt }))
        .resolve(SetTodoStatus, undefined)
        .expectExact(DeleteTodo)
        .resolve(DeleteTodo, undefined)
        .expectExact(Router.Retry);
      assert.deepStrictEqual(story.pending[0]?.command.args, { attempt });
      story.resolve(Router.Retry, 'navigated');
    }),
  );

  it.effect('stays to show a failure when another save succeeds later', () =>
    Effect.gen(function* () {
      const story = yield* Story.make(TodoPageLogic, { filter: 'All' });
      const [, Load] = Router.Attempt.members;
      story
        .loaded('todos', [openTodo, doneTodo])
        .send(TodoPageMessage.RequestedStatusChangeTodoItem({ todo: openTodo, status: 'Done' }))
        .keepPending(SetTodoStatus)
        .send(TodoPageMessage.StartedSaveTodoForm())
        .send(TodoPageMessage.BlockedNavigation({ attempt: Load.make({ href: '/elsewhere' }) }))
        .fail(SetTodoStatus, serverError)
        .send(TodoPageMessage.SucceededSaveTodoForm())
        .expectNone();
      assert.deepStrictEqual(
        story.model,
        TodoPageModel.Idle({
          maybeFailure: Option.some(
            TodoPageFailure.StatusChange({ title: openTodo.title, error: serverError }),
          ),
        }),
      );
    }),
  );

  it('hides the todo being deleted until the delete settles', () => {
    const { optimistic } = DeleteTodo.make({ todoId: openTodo.id });
    assert.deepStrictEqual(Query.applyPatches(optimistic, Todos, {}, [openTodo, doneTodo]), [
      doneTodo,
    ]);
  });

  it('counts only the open todos', () => {
    assert.strictEqual(remainingTodos([openTodo, doneTodo]), '1 left');
    assert.strictEqual(remainingTodos([]), '0 left');
  });

  it('shows the todos the filter asks for', () => {
    const todos = [openTodo, doneTodo];
    assert.deepStrictEqual(Array.filter(todos, matchesFilter('All')), todos);
    assert.deepStrictEqual(Array.filter(todos, matchesFilter('Open')), [openTodo]);
    assert.deepStrictEqual(Array.filter(todos, matchesFilter('Done')), [doneTodo]);
  });

  it.effect('treats a status change on a deleted todo as done', () =>
    Effect.gen(function* () {
      const result = yield* SetTodoStatus.make({ todoId: missing, status: 'Done' }).effect;
      assert.isUndefined(result);
    }),
  );

  it.effect('treats deleting a deleted todo as done', () =>
    Effect.gen(function* () {
      const result = yield* DeleteTodo.make({ todoId: missing }).effect;
      assert.isUndefined(result);
    }),
  );
});
