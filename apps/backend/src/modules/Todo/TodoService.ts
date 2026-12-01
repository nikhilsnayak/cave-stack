import {
  type Todo,
  TodoId,
  TodoNotFound,
  type TodoStatus,
} from '@cave-stack/contracts/modules/Todo';
import { desc, eq } from 'drizzle-orm';
import { Context, DateTime, Effect, Layer } from 'effect';
import { SecureRandom } from 'effect/crypto';

import { DbService, dieOnDatabaseFailure, Todos } from '#db';

export class TodoService extends Context.Service<TodoService>()(
  '@cave-stack/backend/Todo/TodoService',
  {
    make: Effect.gen(function* () {
      const db = yield* DbService;
      const random = yield* SecureRandom.SecureRandom;

      const list = db
        .select()
        .from(Todos)
        .orderBy(desc(Todos.createdAt), desc(Todos.id))
        .pipe(dieOnDatabaseFailure('TodoService.list'), Effect.withSpan('TodoService.list'));

      const create = Effect.fn('TodoService.create')(function* (title: string) {
        const uuid = yield* random.uuidV7();
        const createdAt = yield* DateTime.now;
        const todo: Todo = { id: TodoId.make(uuid), title, status: 'open', createdAt };
        yield* db.insert(Todos).values(todo);
        return todo;
      }, dieOnDatabaseFailure('TodoService.create'));

      const setStatus = Effect.fn('TodoService.setStatus')(function* (
        todoId: TodoId,
        status: TodoStatus,
      ) {
        const [todo] = yield* db
          .update(Todos)
          .set({ status })
          .where(eq(Todos.id, todoId))
          .returning();
        if (todo === undefined) {
          return yield* new TodoNotFound({ todoId });
        }
        return todo;
      }, dieOnDatabaseFailure('TodoService.setStatus'));

      const remove = Effect.fn('TodoService.remove')(function* (todoId: TodoId) {
        const [deleted] = yield* db
          .delete(Todos)
          .where(eq(Todos.id, todoId))
          .returning({ id: Todos.id });
        if (deleted === undefined) {
          return yield* new TodoNotFound({ todoId });
        }
      }, dieOnDatabaseFailure('TodoService.remove'));

      return { list, create, setStatus, remove };
    }),
  },
) {
  static readonly layer = Layer.effect(this, this.make);
}
