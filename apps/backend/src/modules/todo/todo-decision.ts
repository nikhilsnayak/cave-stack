import { OpenTodosLimitReached, TodoNotFound } from '@cave-stack/contracts/modules/todo/errors';
import {
  openTodosLimit,
  type Todo,
  type TodoStatusInput,
} from '@cave-stack/contracts/modules/todo/schemas';
import { type DateTime, Option, Result } from 'effect';

interface TodoCreation {
  readonly openTodos: number;
  readonly request: Pick<Todo, 'id' | 'title'>;
  readonly now: DateTime.Utc;
}

export function create({
  openTodos,
  request: { id, title },
  now,
}: TodoCreation): Result.Result<Todo, OpenTodosLimitReached> {
  return openTodos < openTodosLimit
    ? Result.succeed({ id, title, status: 'Open', createdAt: now })
    : Result.fail(OpenTodosLimitReached.make({}));
}

interface StatusChange {
  readonly maybeStatus: Option.Option<Todo['status']>;
  readonly openTodos: number;
  readonly request: TodoStatusInput;
}

export function setStatus({
  maybeStatus,
  openTodos,
  request: { todoId, status },
}: StatusChange): Result.Result<TodoStatusInput, TodoNotFound | OpenTodosLimitReached> {
  if (Option.isNone(maybeStatus)) {
    return Result.fail(TodoNotFound.make({ todoId }));
  }
  const reopens = status === 'Open' && maybeStatus.value !== 'Open';
  return reopens && openTodos >= openTodosLimit
    ? Result.fail(OpenTodosLimitReached.make({}))
    : Result.succeed({ todoId, status });
}
