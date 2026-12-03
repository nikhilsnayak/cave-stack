import { requestErrorMessage } from '@cave-stack/client-runtime/lib/rpc/RequestError';
import {
  remainingTodos,
  TodoPageLogic,
  TodoPageMessage,
} from '@cave-stack/client-runtime/modules/Todo';
import * as stylex from '@stylexjs/stylex';
import { AsyncResult } from 'effect/reactivity';
import { Html } from 'effect/ui/html';
import { Button } from 'effect/ui/kit';

import { button } from '#internal/theme/controls.ts';
import { colors, space, text } from '#internal/theme/tokens.stylex.ts';

import { TodoForm } from './TodoForm.ts';
import { TodoItem } from './TodoItem.ts';

export const TodoPage = Html.component(TodoPageLogic).make({
  view: (h, model) => {
    const loadFailure = (message: string) =>
      h.div
        .attr('role', 'alert')
        .attrs(stylex.attrs(styles.failure))
        .children(
          h.p.children(message),
          Button(h, { onPress: TodoPageMessage.RequestedRetry() })
            .attrs(stylex.attrs(button.base, button.secondary))
            .children('Try again'),
        );
    return h.section.attrs(stylex.attrs(styles.page)).children(
      h.h1.attrs(stylex.attrs(styles.heading)).children('Todos'),
      TodoForm(h, {
        fallback: () => h.p.attr('role', 'alert').children("The form couldn't load."),
      }),
      model._tag === 'FailedDelete' &&
        h.p
          .attr('role', 'alert')
          .attrs(stylex.attrs(styles.failure))
          .children(`Couldn't delete "${model.title}". ${requestErrorMessage(model.error)}`),
      AsyncResult.matchWithError(h.queries.todos, {
        onInitial: () =>
          h.p.attr('role', 'status').attrs(stylex.attrs(styles.note)).children('Loading todos…'),
        onError: (error) => loadFailure(requestErrorMessage(error)),
        onDefect: () => loadFailure("Your todos couldn't be loaded."),
        onSuccess: ({ value: todos }) =>
          todos.length === 0
            ? h.p.attrs(stylex.attrs(styles.note)).children('Nothing to do. Add a todo above.')
            : h.div.children(
                h.ul
                  .attr('aria-label', 'Todos')
                  .attrs(stylex.attrs(styles.list))
                  .children(
                    todos.map((todo) =>
                      TodoItem(h, {
                        key: todo.id,
                        props: { todo },
                        onEmit: {
                          RequestedDelete: () => TodoPageMessage.RequestedDeleteTodoItem({ todo }),
                        },
                        fallback: () =>
                          h.li
                            .attr('role', 'alert')
                            .attrs(stylex.attrs(styles.failure))
                            .children(`"${todo.title}" couldn't be shown.`),
                      }),
                    ),
                  ),
                h.p.attrs(stylex.attrs(styles.note, styles.count)).children(remainingTodos(todos)),
              ),
      }),
    );
  },
});

const styles = stylex.create({
  page: {
    display: 'grid',
    gap: space.lg,
  },
  heading: {
    fontSize: text.display,
    fontWeight: 800,
    lineHeight: 1,
    letterSpacing: '-0.04em',
  },
  note: {
    fontSize: text.small,
    color: colors.muted,
  },
  list: {
    maxHeight: '50vh',
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    scrollbarGutter: 'stable',
    borderTopWidth: '2px',
    borderTopStyle: 'solid',
    borderTopColor: colors.ink,
  },
  count: {
    paddingTop: space.sm,
    fontVariantNumeric: 'tabular-nums',
  },
  failure: {
    display: 'grid',
    justifyItems: 'start',
    gap: space.sm,
    color: colors.danger,
  },
});
