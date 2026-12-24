import { InternalServerError } from '@cave-stack/contracts/lib/Errors';
import { TodoId, type Todo } from '@cave-stack/contracts/modules/Todo/Schemas';
import { DateTime } from 'effect';

const createdAt = DateTime.makeUnsafe('2026-11-02T09:00:00Z');

export const openTodo: Todo = {
  id: TodoId.make('0193a1b2-0000-7000-8000-000000000001'),
  title: 'Write the README',
  status: 'Open',
  createdAt,
};

export const doneTodo: Todo = {
  id: TodoId.make('0193a1b2-0000-7000-8000-000000000002'),
  title: 'Set up CI',
  status: 'Done',
  createdAt,
};

export const serverError = InternalServerError.make({
  errorId: '0193a1b2-0000-7000-8000-0000000000ff',
});
