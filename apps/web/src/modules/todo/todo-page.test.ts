import { doneTodo, openTodo, serverError } from '@cave-stack/client-runtime/modules/todo/fixtures';
import { TodoItemEvents } from '@cave-stack/client-runtime/modules/todo/todo-item-logic';
import { DeleteTodo, SetTodoStatus } from '@cave-stack/client-runtime/modules/todo/todo-page-logic';
import { OpenTodosLimitReached, TodoNotFound } from '@cave-stack/contracts/modules/todo/errors';
import { assert, describe, it } from '@effect/vitest';
import { Effect } from 'effect';
import { HtmlLocator, HtmlScene } from 'effect/ui/html/testing';
import { Locator } from 'effect/ui/testing';

import { TodoItem } from './todo-item.ts';
import { TodoPage } from './todo-page.ts';

describe('TodoPage', () => {
  it.effect('lists todos and counts the open ones', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoPage, { filter: 'All' });
      scene
        .loaded('todos', [openTodo, doneTodo])
        .expect(HtmlLocator.role('list', { name: 'Todos' }))
        .toExist()
        .expect(Locator.text('1 left'))
        .toExist();
    }),
  );

  it.effect('says when there is nothing to do', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoPage, { filter: 'All' });
      scene.loaded('todos', []).expect(Locator.text('Nothing to do. Add a todo above.')).toExist();
    }),
  );

  it.effect('marks the active filter, counts every open todo and says when none match', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoPage, { filter: 'Done' });
      scene
        .loaded('todos', [openTodo, doneTodo])
        .expect(Locator.attr('aria-pressed', 'true'))
        .toHaveText('Done')
        .expect(Locator.text('1 left'))
        .toExist()
        .loaded('todos', [openTodo])
        .expect(Locator.text('Nothing done yet.'))
        .toExist();
    }),
  );

  it.effect('keeps the todos on screen when loading them again fails', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoPage, { filter: 'All' });
      scene
        .loaded('todos', [openTodo, doneTodo])
        .loadFailed('todos', serverError)
        .expect(HtmlLocator.role('list', { name: 'Todos' }))
        .toExist()
        .expect(Locator.text('1 left'))
        .toExist();
    }),
  );

  it.effect('changes the status a row asks for and explains a failure', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoPage, { filter: 'All' });
      scene
        .loaded('todos', [openTodo, doneTodo])
        .childEmit(TodoItem, openTodo.id, TodoItemEvents.RequestedStatusChange({ status: 'Done' }))
        .expectExact(SetTodoStatus)
        .fail(SetTodoStatus, serverError)
        .expect(HtmlLocator.role('alert'))
        .toHaveText(
          `Couldn't update "${openTodo.title}". Something went wrong on our side. Reference ${serverError.errorId}.`,
        );
    }),
  );

  it.effect('says when the todo to change was already deleted', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoPage, { filter: 'All' });
      scene
        .loaded('todos', [openTodo, doneTodo])
        .childEmit(TodoItem, openTodo.id, TodoItemEvents.RequestedStatusChange({ status: 'Done' }))
        .fail(SetTodoStatus, TodoNotFound.make({ todoId: openTodo.id }))
        .expect(HtmlLocator.role('alert'))
        .toHaveText(`"${openTodo.title}" was already deleted.`);
    }),
  );

  it.effect('says why a todo stays done when there are too many open todos', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoPage, { filter: 'All' });
      scene
        .loaded('todos', [openTodo, doneTodo])
        .childEmit(TodoItem, doneTodo.id, TodoItemEvents.RequestedStatusChange({ status: 'Open' }))
        .fail(SetTodoStatus, OpenTodosLimitReached.make({}))
        .expect(HtmlLocator.role('alert'))
        .toHaveText(
          `Couldn't update "${doneTodo.title}". You already have 100 open todos. Finish or delete one first.`,
        );
    }),
  );

  it.effect('deletes the todo a row asks to delete', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoPage, { filter: 'All' });
      scene
        .loaded('todos', [openTodo, doneTodo])
        .childEmit(TodoItem, openTodo.id, TodoItemEvents.RequestedDelete())
        .expectExact(DeleteTodo);
      assert.deepStrictEqual(scene.pending[0]?.command.args, { todoId: openTodo.id });
      scene.resolve(DeleteTodo, undefined);
    }),
  );
});
