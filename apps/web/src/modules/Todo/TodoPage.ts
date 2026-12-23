import { requestErrorMessage } from '@cave-stack/client-runtime/lib/rpc/RequestError';
import {
  loadFailureMessage,
  remainingTodos,
  TodoPageLayer,
  TodoPageLogic,
  TodoPageMessage,
  TodoPageModel,
} from '@cave-stack/client-runtime/modules/Todo/TodoPageLogic';
import * as stylex from '@stylexjs/stylex';
import { Array, Option } from 'effect';
import { AsyncResult } from 'effect/reactivity';
import { Component } from 'effect/ui';
import { Html } from 'effect/ui/html';
import { Button } from 'effect/ui/kit';

import { button } from '#lib/theme/Controls.ts';
import { colors, space, text } from '#lib/theme/Tokens.stylex.ts';

import { TodoForm } from './TodoForm.ts';
import { TodoItem } from './TodoItem.ts';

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

export const TodoPage = Html.component(TodoPageLogic)
  .make({
    view: (h, model) =>
      h.section.attrs(stylex.attrs(styles.page)).children(
        h.h1.attrs(stylex.attrs(styles.heading)).children('Todos'),
        TodoForm(h, {
          fallback: () => h.p.attr('role', 'alert').children("The form couldn't load."),
        }),
        TodoPageModel.guards.Failed(model) &&
          h.p
            .attr('role', 'alert')
            .attrs(stylex.attrs(styles.failure))
            .children(`Couldn't delete "${model.title}". ${requestErrorMessage(model.error)}`),
        h.queries.todos.pipe(
          AsyncResult.match({
            onInitial: () =>
              h.p
                .attr('role', 'status')
                .attrs(stylex.attrs(styles.note))
                .children('Loading todos…'),
            onFailure: ({ cause }) =>
              h.div
                .attr('role', 'alert')
                .attrs(stylex.attrs(styles.failure))
                .children(
                  h.p.children(loadFailureMessage(cause)),
                  Button(h, { onPress: TodoPageMessage.ClickedRetry() })
                    .attrs(stylex.attrs(button.base, button.secondary))
                    .children('Try again'),
                ),
            onSuccess: () => null,
          }),
        ),
        h.queries.todos.pipe(
          AsyncResult.value,
          Option.map((todos) =>
            Array.isReadonlyArrayEmpty(todos)
              ? h.p.attrs(stylex.attrs(styles.note)).children('Nothing to do. Add a todo above.')
              : h.div.children(
                  h.ul
                    .attr('aria-label', 'Todos')
                    .attrs(stylex.attrs(styles.list))
                    .children(
                      Array.map(todos, (todo) =>
                        TodoItem(h, {
                          key: todo.id,
                          props: { todo },
                          onEmit: {
                            RequestedDelete: () =>
                              TodoPageMessage.RequestedDeleteTodoItem({ todo }),
                          },
                          fallback: () =>
                            h.li
                              .attr('role', 'alert')
                              .attrs(stylex.attrs(styles.failure))
                              .children(`"${todo.title}" couldn't be shown.`),
                        }),
                      ),
                    ),
                  h.p
                    .attrs(stylex.attrs(styles.note, styles.count))
                    .children(remainingTodos(todos)),
                ),
          ),
          Option.getOrNull,
        ),
      ),
  })
  .pipe(Component.provide(TodoPageLayer));
