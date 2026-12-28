import { doneTodo, openTodo } from '@cave-stack/client-runtime/modules/todo/fixtures';
import { Case } from 'effect/ui/testing';

import { TodoItem } from './todo-item.ts';

export const TodoItemCases = Case.make(TodoItem, {
  open: { props: { todo: openTodo } },
  done: { props: { todo: doneTodo } },
});
