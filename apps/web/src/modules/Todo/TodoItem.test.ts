import { doneTodo, openTodo } from '@cave-stack/client-runtime/modules/Todo/Fixtures';
import { TodoItemEvents } from '@cave-stack/client-runtime/modules/Todo/TodoItemLogic';
import { SetTodoStatus } from '@cave-stack/client-runtime/modules/Todo/Todos';
import { InternalServerError } from '@cave-stack/contracts/lib/Errors';
import { assert, describe, it } from '@effect/vitest';
import { Effect } from 'effect';
import { HtmlLocator, HtmlScene } from 'effect/ui/html/testing';
import { Checkbox } from 'effect/ui/kit';

import { TodoItem } from './TodoItem.ts';

const errorId = '0193a1b2-0000-7000-8000-0000000000ff';

describe('TodoItem', () => {
  it.effect('shows whether the todo is done', () =>
    Effect.gen(function* () {
      const open = yield* HtmlScene.make(TodoItem, { todo: openTodo });
      open.expect(HtmlLocator.role('checkbox', { name: openTodo.title })).toBeChecked(false);
      const done = yield* HtmlScene.make(TodoItem, { todo: doneTodo });
      done.expect(HtmlLocator.role('checkbox', { name: doneTodo.title })).toBeChecked();
    }),
  );

  it.effect('marks the todo done and explains a failure', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(TodoItem, { todo: openTodo });
      s.childEmit(Checkbox, { _tag: 'Toggled', checked: true }).expectExact(SetTodoStatus);
      assert.deepStrictEqual(s.pending[0]?.command.args, { todoId: openTodo.id, status: 'done' });
      s.fail(SetTodoStatus, new InternalServerError({ errorId }))
        .expect(HtmlLocator.role('alert'))
        .toHaveText(`Something went wrong on our side. Reference ${errorId}.`);
    }),
  );

  it.effect('asks its list to delete the todo', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(TodoItem, { todo: openTodo });
      s.click(HtmlLocator.role('button', { name: `Delete ${openTodo.title}` })).emitted(
        TodoItemEvents.RequestedDelete(),
      );
    }),
  );
});
