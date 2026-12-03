import { InternalServerError } from '@cave-stack/contracts/InternalServerError';
import { assert, describe, it } from '@effect/vitest';
import { Effect } from 'effect';
import { Story } from 'effect/ui/testing';

import {
  RefetchTodos,
  remainingTodos,
  TodoPageLogic,
  TodoPageMessage,
  TodoPageModel,
} from '#modules/Todo/TodoPageLogic.ts';
import { DeleteTodo } from '#modules/Todo/Todos.ts';

import { doneTodo, openTodo } from './support/todos.ts';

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
