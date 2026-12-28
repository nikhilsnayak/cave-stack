import { Todos } from '@cave-stack/client-runtime/modules/todo/queries';
import {
  loadFailureMessage,
  TodoLoadStateLogic,
  TodoLoadStateMessage,
} from '@cave-stack/client-runtime/modules/todo/todo-load-state-logic';
import * as stylex from '@stylexjs/stylex';
import { AsyncResult } from 'effect/reactivity';
import { Component } from 'effect/ui';
import { Html } from 'effect/ui/html';
import { Button } from 'effect/ui/kit';

import { button } from '#lib/theme/controls.ts';
import { colors, space, text } from '#lib/theme/tokens.stylex.ts';

const styles = stylex.create({
  loading: {
    fontSize: text.small,
    color: colors.muted,
  },
  failure: {
    display: 'grid',
    justifyItems: 'start',
    gap: space.sm,
    color: colors.danger,
  },
});

export const TodoLoadState = Html.component(TodoLoadStateLogic)
  .make({
    view: (h) =>
      h.queries.todos.pipe(
        AsyncResult.match({
          onInitial: () =>
            h.p
              .attr('role', 'status')
              .attrs(stylex.attrs(styles.loading))
              .children('Loading todos…'),
          onFailure: ({ cause }) =>
            h.div
              .attr('role', 'alert')
              .attrs(stylex.attrs(styles.failure))
              .children(
                h.p.children(loadFailureMessage(cause)),
                Button(h, { onPress: TodoLoadStateMessage.ClickedRetry() })
                  .attrs(stylex.attrs(button.base, button.secondary))
                  .children('Try again'),
              ),
          onSuccess: () => h.div.attr('hidden', ''),
        }),
      ),
  })
  .pipe(Component.provide(Todos.layer));
