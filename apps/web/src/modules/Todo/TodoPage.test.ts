import { doneTodo, openTodo } from '@cave-stack/client-runtime/modules/Todo/Fixtures';
import { TodoItemEvents } from '@cave-stack/client-runtime/modules/Todo/TodoItemLogic';
import { DeleteTodo, RefetchTodos } from '@cave-stack/client-runtime/modules/Todo/TodoPageLogic';
import { InternalServerError } from '@cave-stack/contracts/lib/Errors';
import { assert, describe, it } from '@effect/vitest';
import { Effect } from 'effect';
import { HtmlLocator, HtmlScene } from 'effect/ui/html/testing';
import { Locator } from 'effect/ui/testing';

import { TodoItem } from './TodoItem.ts';
import { TodoPage } from './TodoPage.ts';

describe('TodoPage', () => {
  it.effect('lists todos and counts the open ones', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(TodoPage, {});
      s.expect(HtmlLocator.role('status'))
        .toHaveText('Loading todos…')
        .loaded('todos', [openTodo, doneTodo])
        .expect(HtmlLocator.role('list', { name: 'Todos' }))
        .toExist()
        .expect(Locator.text('1 left'))
        .toExist();
    }),
  );

  it.effect('says when there is nothing to do', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(TodoPage, {});
      s.loaded('todos', []).expect(Locator.text('Nothing to do. Add a todo above.')).toExist();
    }),
  );

  it.effect('offers a retry when the todos fail to load', () =>
    Effect.gen(function* () {
      const errorId = '0193a1b2-0000-7000-8000-0000000000ff';
      const s = yield* HtmlScene.make(TodoPage, {});
      s.loadFailed('todos', new InternalServerError({ errorId }))
        .expect(HtmlLocator.role('alert'))
        .toHaveText(`Something went wrong on our side. Reference ${errorId}.Try again`)
        .click(HtmlLocator.role('button', { name: 'Try again' }))
        .expectExact(RefetchTodos)
        .resolve(RefetchTodos, undefined);
    }),
  );

  it.effect('deletes the todo a row asks to delete', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(TodoPage, {});
      s.loaded('todos', [openTodo, doneTodo])
        .childEmit(TodoItem, openTodo.id, TodoItemEvents.RequestedDelete())
        .expectExact(DeleteTodo);
      assert.deepStrictEqual(s.pending[0]?.command.args, { todoId: openTodo.id });
      s.resolve(DeleteTodo, undefined);
    }),
  );
});
