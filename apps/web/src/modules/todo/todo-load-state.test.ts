import { serverError } from '@cave-stack/client-runtime/modules/todo/fixtures';
import { RefetchTodos } from '@cave-stack/client-runtime/modules/todo/todo-load-state-logic';
import { describe, it } from '@effect/vitest';
import { Effect } from 'effect';
import { HtmlLocator, HtmlScene } from 'effect/ui/html/testing';

import { TodoLoadState } from './todo-load-state.ts';

describe('TodoLoadState', () => {
  it.effect('shows loading until the todos arrive', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoLoadState, {});
      scene
        .expect(HtmlLocator.role('status'))
        .toHaveText('Loading todos…')
        .loaded('todos', [])
        .expect(HtmlLocator.role('status'))
        .toBeAbsent();
    }),
  );

  it.effect('offers a retry when the todos fail to load', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoLoadState, {});
      scene
        .loadFailed('todos', serverError)
        .expect(HtmlLocator.role('alert'))
        .toHaveText(`Something went wrong on our side. Reference ${serverError.errorId}.Try again`)
        .click(HtmlLocator.role('button', { name: 'Try again' }))
        .expectExact(RefetchTodos)
        .resolve(RefetchTodos, undefined);
    }),
  );
});
