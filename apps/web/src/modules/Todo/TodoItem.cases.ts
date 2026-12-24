import { doneTodo, openTodo } from '@cave-stack/client-runtime/modules/Todo/Fixtures';
import { Case } from 'effect/ui/testing';

import { TodoItem } from './TodoItem.ts';

export const TodoItemCases = Case.make(TodoItem, {
  open: { props: { todo: openTodo } },
  done: { props: { todo: doneTodo } },
});
