import { InternalServerError } from '@cave-stack/contracts/InternalServerError';
import { assert, describe, it } from '@effect/vitest';
import { Effect } from 'effect';
import { Story } from 'effect/ui/testing';

import { TodoItemEvents, TodoItemLogic, TodoItemMessage } from '#modules/Todo/TodoItemLogic.ts';
import { SetTodoStatus } from '#modules/Todo/Todos.ts';

import { openTodo } from './support/todos.ts';

const errorId = '0193a1b2-0000-7000-8000-0000000000ff';

describe('TodoItemLogic', () => {
  it.effect('sets the status asked for and keeps a failure until the next try', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoItemLogic, { todo: openTodo });
      s.send(TodoItemMessage.ToggledDone({ checked: true })).expectExact(SetTodoStatus);
      assert.deepStrictEqual(s.pending[0]?.command.args, { todoId: openTodo.id, status: 'done' });
      s.fail(SetTodoStatus, new InternalServerError({ errorId }));
      assert.strictEqual(s.model._tag, 'Failed');
      s.send(TodoItemMessage.ToggledDone({ checked: true })).expectExact(SetTodoStatus);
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
