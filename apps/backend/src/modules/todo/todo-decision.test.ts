import {
  openTodosLimit,
  TodoId,
  type TodoStatus,
} from '@cave-stack/contracts/modules/todo/schemas';
import { assert, describe, it } from '@effect/vitest';
import { DateTime, Option, Result } from 'effect';

import * as TodoDecision from './todo-decision.ts';

const todoId = TodoId.make('0193a1b2-0000-7000-8000-000000000001');
const now = DateTime.makeUnsafe('2026-11-02T09:00:00Z');

function change(from: TodoStatus, to: TodoStatus) {
  return TodoDecision.setStatus({
    maybeStatus: Option.some(from),
    openTodos: openTodosLimit,
    request: { todoId, status: to },
  });
}

describe('TodoDecision', () => {
  it('creates an open todo up to the limit', () => {
    const request = { id: todoId, title: 'Ship it' };
    assert.deepStrictEqual(
      TodoDecision.create({ openTodos: openTodosLimit - 1, request, now }),
      Result.succeed({ ...request, status: 'Open', createdAt: now }),
    );
    const refused = TodoDecision.create({ openTodos: openTodosLimit, request, now });
    assert(Result.isFailure(refused));
    assert.strictEqual(refused.failure._tag, 'OpenTodosLimitReached');
  });

  it('at the limit, refuses only a change that opens another todo', () => {
    const reopened = change('Done', 'Open');
    assert(Result.isFailure(reopened));
    assert.strictEqual(reopened.failure._tag, 'OpenTodosLimitReached');
    assert.isTrue(Result.isSuccess(change('Open', 'Open')));
    assert.isTrue(Result.isSuccess(change('Open', 'Done')));
    assert.isTrue(Result.isSuccess(change('Done', 'Done')));
  });

  it('says that a todo is missing before it checks the limit', () => {
    const refused = TodoDecision.setStatus({
      maybeStatus: Option.none(),
      openTodos: openTodosLimit,
      request: { todoId, status: 'Open' },
    });
    assert(Result.isFailure(refused));
    assert.strictEqual(refused.failure._tag, 'TodoNotFound');
  });
});
