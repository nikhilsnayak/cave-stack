import { type Todo, TodoId } from '@cave-stack/contracts/modules/Todo/Schemas';
import { Array, Option, Schema } from 'effect';
import { AsyncResult } from 'effect/reactivity';
import { Component, Head } from 'effect/ui';

import { Todos } from './Queries.ts';

export function findTodo(todoId: TodoId) {
  return (todos: ReadonlyArray<Todo>) => Array.findFirst(todos, ({ id }) => id === todoId);
}

export const todoNotFoundTitle = 'Todo not found';

export const TodoDetailPageLogic = Component.define({
  name: 'TodoDetailPage',
  props: Schema.Struct({ todoId: TodoId }),
  model: Schema.Null,
  message: Schema.Never,
  queries: { todos: { query: Todos, args: () => ({}) } },
}).logic({
  init: () => null,
  update: () => null,
  head: ({ props, queries }) => [
    Head.title(
      queries.todos.pipe(
        AsyncResult.value,
        Option.match({
          onNone: () => 'Todo',
          onSome: (todos) =>
            findTodo(props.todoId)(todos).pipe(
              Option.match({ onNone: () => todoNotFoundTitle, onSome: ({ title }) => title }),
            ),
        }),
      ),
    ),
  ],
});
