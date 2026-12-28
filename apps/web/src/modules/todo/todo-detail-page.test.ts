import { doneTodo, openTodo } from '@cave-stack/client-runtime/modules/todo/fixtures';
import { describe, it } from '@effect/vitest';
import { DateTime, Effect } from 'effect';
import { HtmlLocator, HtmlScene } from 'effect/ui/html/testing';
import { Locator } from 'effect/ui/testing';

import { TodoDetailPage } from './todo-detail-page.ts';

describe('TodoDetailPage', () => {
  it.effect('shows the title, status and creation time of its todo', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoDetailPage, { todoId: doneTodo.id });
      scene
        .loaded('todos', [openTodo, doneTodo])
        .expect(HtmlLocator.role('heading', { name: doneTodo.title }))
        .toExist()
        .expect(Locator.text('Done'))
        .toExist()
        .expect(Locator.tag('time'))
        .toHaveAttribute('datetime', DateTime.formatIso(doneTodo.createdAt));
    }),
  );

  it.effect('says when no todo has the id', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoDetailPage, { todoId: doneTodo.id });
      scene
        .loaded('todos', [openTodo])
        .expect(HtmlLocator.role('heading', { name: 'Todo not found' }))
        .toExist();
    }),
  );
});
