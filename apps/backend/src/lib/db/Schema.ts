import { type TodoId, TodoStatus } from '@cave-stack/contracts/modules/Todo';
import { desc, sql } from 'drizzle-orm';
import { check, customType, index, snakeCase, text } from 'drizzle-orm/sqlite-core';
import { DateTime } from 'effect';

const table = snakeCase.table;

const dateTimeColumn = customType<{
  data: DateTime.Utc;
  driverData: number;
  jsonData: number;
}>({
  dataType: () => 'integer',
  toDriver: DateTime.toEpochMillis,
  fromDriver: DateTime.makeUnsafe,
  fromJson: DateTime.makeUnsafe,
});

export const Todos = table(
  'todos',
  {
    id: text().$type<TodoId>().primaryKey(),
    title: text().notNull(),
    status: text({ enum: TodoStatus.literals }).notNull(),
    createdAt: dateTimeColumn().notNull(),
  },
  (todo) => [
    check(
      'todos_title_valid',
      sql`length(${todo.title}) BETWEEN 1 AND 200 AND ${todo.title} = trim(${todo.title})`,
    ),
    check('todos_status_valid', sql`${todo.status} IN ('open', 'done')`),
    index('todos_created_at').on(desc(todo.createdAt)),
  ],
);
