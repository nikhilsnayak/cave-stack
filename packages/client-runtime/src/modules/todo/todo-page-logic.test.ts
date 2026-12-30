import { assert, describe, it } from '@effect/vitest';
import { Array, Effect, Option } from 'effect';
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

describe('TodoPageLogic', () => {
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
      story.send(markDone).expectExact(SetTodoStatus).resolve(SetTodoStatus, doneTodo);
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
        .resolve(SetTodoStatus, doneTodo)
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
});
