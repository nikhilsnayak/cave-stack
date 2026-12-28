import { TodoNotFound } from '@cave-stack/contracts/modules/todo/errors';
import { Todo, TodoId, TodoStatus } from '@cave-stack/contracts/modules/todo/schemas';
import { Context, DateTime, Effect, Layer, Schema } from 'effect';
import { SecureRandom } from 'effect/crypto';
import { SqlClient, SqlSchema } from 'effect/sql';

const TodoRow = Schema.Struct({ ...Todo.fields, createdAt: Schema.DateTimeUtcFromMillis });

export class TodoService extends Context.Service<TodoService>()(
  '@cave-stack/backend/modules/todo/todo-service/TodoService',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const random = yield* SecureRandom.SecureRandom;

      const selectTodos = SqlSchema.findAll({
        Request: Schema.Void,
        Result: TodoRow,
        execute: () => sql`
          SELECT id, title, status, created_at FROM todos ORDER BY created_at DESC, id DESC
        `,
      });

      const updateStatus = SqlSchema.findOne({
        Request: Schema.Struct({ todoId: TodoId, status: TodoStatus }),
        Result: TodoRow,
        execute: ({ todoId, status }) => sql`
          UPDATE todos SET status = ${status} WHERE id = ${todoId}
          RETURNING id, title, status, created_at
        `,
      });

      const deleteTodo = SqlSchema.findOne({
        Request: TodoId,
        Result: Schema.Struct({ id: TodoId }),
        execute: (todoId) => sql`DELETE FROM todos WHERE id = ${todoId} RETURNING id`,
      });

      const insertTodo = SqlSchema.void({
        Request: TodoRow,
        execute: (row) => sql`INSERT INTO todos ${sql.insert(row)}`,
      });

      const list = selectTodos(undefined).pipe(Effect.orDie, Effect.withSpan('TodoService.list'));

      const create = Effect.fn('TodoService.create')(function* (title: string) {
        const uuid = yield* random.uuidV7();
        const createdAt = yield* DateTime.now;
        const todo: Todo = { id: TodoId.make(uuid), title, status: 'Open', createdAt };
        yield* insertTodo(todo);

        return todo;
      }, Effect.orDie);

      const setStatus = (todoId: TodoId, status: TodoStatus) =>
        updateStatus({ todoId, status }).pipe(
          Effect.catchTags({
            NoSuchElementError: () => TodoNotFound.make({ todoId }),
            SchemaError: Effect.die,
            SqlError: Effect.die,
          }),
          Effect.withSpan('TodoService.setStatus'),
        );

      const remove = (todoId: TodoId) =>
        deleteTodo(todoId).pipe(
          Effect.asVoid,
          Effect.catchTags({
            NoSuchElementError: () => TodoNotFound.make({ todoId }),
            SchemaError: Effect.die,
            SqlError: Effect.die,
          }),
          Effect.withSpan('TodoService.remove'),
        );

      return { list, create, setStatus, remove };
    }),
  },
) {
  static readonly layer = Layer.effect(this, this.make);
}
