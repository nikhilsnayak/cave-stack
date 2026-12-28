import { describe, it } from '@effect/vitest';
import { Effect } from 'effect';
import { Story } from 'effect/ui/testing';

import { openTodo } from './fixtures.ts';
import { TodoItemEvents, TodoItemLogic, TodoItemMessage } from './todo-item-logic.ts';

describe('TodoItemLogic', () => {
  it.effect('leaves changing and deleting the todo to its list', () =>
    Effect.gen(function* () {
      const story = yield* Story.make(TodoItemLogic, { todo: openTodo });
      story
        .send(TodoItemMessage.ToggledDoneCheckbox({ status: 'Done' }))
        .expectNone()
        .emitted(TodoItemEvents.RequestedStatusChange({ status: 'Done' }))
        .send(TodoItemMessage.ClickedDelete())
        .expectNone()
        .emitted(TodoItemEvents.RequestedDelete());
    }),
  );
});
