import { Schema } from 'effect';

export const TodoId = Schema.String.check(Schema.isUUID()).pipe(Schema.brand('TodoId'));
export type TodoId = typeof TodoId.Type;

export const TodoStatus = Schema.Literals(['Open', 'Done']);
export type TodoStatus = typeof TodoStatus.Type;

export const todoTitleMaxLength = 200;

export const openTodosLimit = 100;

export const TodoTitle = Schema.Trimmed.check(
  Schema.isNonEmpty(),
  Schema.isMaxLength(todoTitleMaxLength),
);

export const Todo = Schema.Struct({
  id: TodoId,
  title: TodoTitle,
  status: TodoStatus,
  createdAt: Schema.DateTimeUtc,
});
export type Todo = typeof Todo.Type;

export const TodoCreateInput = Schema.Struct({ title: TodoTitle });
export type TodoCreateInput = typeof TodoCreateInput.Type;

export const TodoKey = Schema.Struct({ todoId: TodoId });
export type TodoKey = typeof TodoKey.Type;

export const TodoStatusInput = Schema.Struct({ ...TodoKey.fields, status: TodoStatus });
export type TodoStatusInput = typeof TodoStatusInput.Type;
