import { OpenTodosLimitReached, TodoNotFound } from '@cave-stack/contracts/modules/todo/errors';
import {
  openTodosLimit,
  type Todo,
  type TodoStatusInput,
} from '@cave-stack/contracts/modules/todo/schemas';
import { type DateTime, Option, Result } from 'effect';

export function create({
  openTodos,
  request: { id, title },
  now,
}: {
  readonly openTodos: number;
  readonly request: Pick<Todo, 'id' | 'title'>;
  readonly now: DateTime.Utc;
}): Result.Result<Todo, OpenTodosLimitReached> {
  return openTodos < openTodosLimit
    ? Result.succeed({ id, title, status: 'Open', createdAt: now })
    : Result.fail(OpenTodosLimitReached.make({}));
}

export function setStatus({
  maybeStatus,
  openTodos,
  request: { todoId, status },
}: {
  readonly maybeStatus: Option.Option<Todo['status']>;
  readonly openTodos: number;
  readonly request: TodoStatusInput;
}): Result.Result<TodoStatusInput, TodoNotFound | OpenTodosLimitReached> {
  if (Option.isNone(maybeStatus)) {
    return Result.fail(TodoNotFound.make({ todoId }));
  }
  const reopens = status === 'Open' && maybeStatus.value !== 'Open';
  return reopens && openTodos >= openTodosLimit
    ? Result.fail(OpenTodosLimitReached.make({}))
    : Result.succeed({ todoId, status });
}
