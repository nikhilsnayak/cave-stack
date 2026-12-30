import { TodoNotFound } from '@cave-stack/contracts/modules/todo/errors';
import { Todo, TodoId, TodoStatus } from '@cave-stack/contracts/modules/todo/schemas';
import { Array, Context, DateTime, Effect, Layer, Option, Schema } from 'effect';
import { SecureRandom } from 'effect/crypto';
import { SqlClient, SqlSchema } from 'effect/sql';

import { retryOnConflict } from '#lib/db/retry-on-conflict.ts';
import { SqlBatch } from '#lib/db/sql-batch.ts';

import * as TodoDecision from './todo-decision.ts';

const TodoRow = Schema.Struct({ ...Todo.fields, createdAt: Schema.DateTimeUtcFromMillis });

const retryWhenLimitReached = retryOnConflict('todos_open_limit');

export class TodoService extends Context.Service<TodoService>()(
  '@cave-stack/backend/modules/todo/todo-service/TodoService',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;
      const random = yield* SecureRandom.SecureRandom;
      const batch = yield* SqlBatch;

      const openTodos = {
        row: Schema.Struct({ id: TodoId }),
        query: sql`SELECT id FROM todos WHERE status = ${TodoStatus.make('Open')}`,
      };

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

      const deleteTodo = SqlSchema.void({
        Request: TodoId,
        execute: (todoId) => sql`DELETE FROM todos WHERE id = ${todoId}`,
      });

      const insertTodo = SqlSchema.void({
        Request: TodoRow,
        execute: (row) => sql`INSERT INTO todos ${sql.insert(row)}`,
      });

      const list = selectTodos(undefined).pipe(Effect.orDie, Effect.withSpan('TodoService.list'));

      const create = Effect.fn('TodoService.create')(
        function* (title: string) {
          const uuid = yield* random.uuidV7();
          const now = yield* DateTime.now;
          const { open } = yield* batch.read({ open: openTodos });
          const todo = yield* TodoDecision.create({
            openTodos: open.length,
            request: { id: TodoId.make(uuid), title },
            now,
          }).pipe(Effect.fromResult);
          yield* insertTodo(todo);

          return todo;
        },
        retryWhenLimitReached,
        Effect.catchTags({ SchemaError: Effect.die, SqlError: Effect.die }),
      );

      const setStatus = Effect.fn('TodoService.setStatus')(
        function* (todoId: TodoId, status: TodoStatus) {
          const { found, open } = yield* batch.read({
            found: {
              row: Schema.Struct({ status: TodoStatus }),
              query: sql`SELECT status FROM todos WHERE id = ${todoId}`,
            },
            open: openTodos,
          });
          const change = yield* TodoDecision.setStatus({
            maybeStatus: Array.head(found).pipe(Option.map((todo) => todo.status)),
            openTodos: open.length,
            request: { todoId, status },
          }).pipe(Effect.fromResult);

          return yield* updateStatus(change).pipe(
            Effect.catchTag('NoSuchElementError', () => TodoNotFound.make({ todoId })),
          );
        },
        retryWhenLimitReached,
        Effect.catchTags({ SchemaError: Effect.die, SqlError: Effect.die }),
      );

      const remove = (todoId: TodoId) =>
        deleteTodo(todoId).pipe(Effect.orDie, Effect.withSpan('TodoService.remove'));

      return { list, create, setStatus, remove };
    }),
  },
) {
  static readonly layer = Layer.effect(this, this.make).pipe(Layer.provide(SqlBatch.layer));
}
