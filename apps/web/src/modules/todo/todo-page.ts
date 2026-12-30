import { requestErrorMessage } from '@cave-stack/client-runtime/lib/rpc/request-error';
import { openTodosLimitText } from '@cave-stack/client-runtime/modules/todo/open-todos-limit-text';
import {
  emptyListMessages,
  matchesFilter,
  remainingTodos,
  TodoFilter,
  TodoPageFailure,
  TodoPageLayer,
  TodoPageLogic,
  TodoPageMessage,
  TodoPageModel,
} from '@cave-stack/client-runtime/modules/todo/todo-page-logic';
import * as stylex from '@stylexjs/stylex';
import { Array, Option, Predicate } from 'effect';
import { AsyncResult } from 'effect/reactivity';
import { Component } from 'effect/ui';
import { Html } from 'effect/ui/html';
import { Button } from 'effect/ui/kit';

import { heading } from '#lib/theme/controls.ts';
import { colors, space, text } from '#lib/theme/tokens.stylex.ts';

import { TodoForm } from './todo-form.ts';
import { TodoItem } from './todo-item.ts';
import { TodoLoadState } from './todo-load-state.ts';

const styles = stylex.create({
  page: {
    display: 'grid',
    gap: space.lg,
  },
  note: {
    fontSize: text.small,
    color: colors.muted,
  },
  filters: {
    display: 'flex',
    gap: space.md,
    paddingBottom: space.sm,
    fontSize: text.small,
  },
  filter: {
    color: { default: colors.muted, ':hover': colors.ink },
    padding: 0,
    backgroundColor: 'transparent',
    borderWidth: 0,
    cursor: 'pointer',
  },
  activeFilter: {
    color: colors.ink,
    fontWeight: 700,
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
    color: colors.danger,
  },
});

function failureMessage(failure: TodoPageFailure) {
  return TodoPageFailure.match(failure, {
    StatusChange: ({ title, error }) => {
      if (Predicate.isTagged(error, 'TodoNotFound')) {
        return `"${title}" was already deleted.`;
      }
      const reason = Predicate.isTagged(error, 'OpenTodosLimitReached')
        ? openTodosLimitText
        : requestErrorMessage(error);
      return `Couldn't update "${title}". ${reason}`;
    },
    Delete: ({ title, error }) => `Couldn't delete "${title}". ${requestErrorMessage(error)}`,
  });
}

export const TodoPage = Html.component(TodoPageLogic)
  .make({
    view: (h, model) =>
      h.section.attrs(stylex.attrs(styles.page)).children(
        h.h1.attrs(stylex.attrs(heading.page)).children('Todos'),
        TodoForm(h, {
          onEmit: {
            StartedSave: () => TodoPageMessage.StartedSaveTodoForm(),
            SucceededSave: () => TodoPageMessage.SucceededSaveTodoForm(),
            FailedSave: () => TodoPageMessage.FailedSaveTodoForm(),
          },
          fallback: () => h.p.attr('role', 'alert').children("The form couldn't load."),
        }),
        model.maybeFailure.pipe(
          Option.map((failure) =>
            h.p
              .attr('role', 'alert')
              .attrs(stylex.attrs(styles.failure))
              .children(failureMessage(failure)),
          ),
          Option.getOrNull,
        ),
        TodoPageModel.guards.Saving(model) &&
          Option.isSome(model.maybeNext) &&
          h.p.attr('role', 'status').attrs(stylex.attrs(styles.note)).children('Saving…'),
        TodoLoadState(h, {}),
        h.queries.todos.pipe(
          AsyncResult.value,
          Option.map((todos) => {
            const { filter } = h.props;
            const shownTodos = Array.filter(todos, matchesFilter(filter));
            return h.div.children(
              h.div
                .attr('role', 'group')
                .attr('aria-label', 'Filter todos')
                .attrs(stylex.attrs(styles.filters))
                .children(
                  Array.map(TodoFilter.literals, (status) =>
                    Button(h, { onPress: TodoPageMessage.ClickedFilter({ filter: status }) })
                      .attr('aria-pressed', status === filter ? 'true' : 'false')
                      .attrs(stylex.attrs(styles.filter, status === filter && styles.activeFilter))
                      .children(status),
                  ),
                ),
              Array.isReadonlyArrayEmpty(shownTodos)
                ? h.p.attrs(stylex.attrs(styles.note)).children(emptyListMessages[filter])
                : h.ul
                    .attr('aria-label', 'Todos')
                    .attrs(stylex.attrs(styles.list))
                    .children(
                      Array.map(shownTodos, (todo) =>
                        TodoItem(h, {
                          key: todo.id,
                          props: { todo },
                          onEmit: {
                            RequestedStatusChange: ({ status }) =>
                              TodoPageMessage.RequestedStatusChangeTodoItem({ todo, status }),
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
              Array.isReadonlyArrayNonEmpty(todos) &&
                h.p.attrs(stylex.attrs(styles.note, styles.count)).children(remainingTodos(todos)),
            );
          }),
          Option.getOrNull,
        ),
      ),
  })
  .pipe(Component.provide(TodoPageLayer));
