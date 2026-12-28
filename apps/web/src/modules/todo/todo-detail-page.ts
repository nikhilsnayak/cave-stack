import { Todos } from '@cave-stack/client-runtime/modules/todo/queries';
import {
  findTodo,
  TodoDetailPageLogic,
  todoNotFoundTitle,
} from '@cave-stack/client-runtime/modules/todo/todo-detail-page-logic';
import { AppRoute } from '@cave-stack/web/routes';
import * as stylex from '@stylexjs/stylex';
import { DateTime, Option } from 'effect';
import { AsyncResult } from 'effect/reactivity';
import { Component } from 'effect/ui';
import { Html } from 'effect/ui/html';

import { heading } from '#lib/theme/controls.ts';
import { colors, space, text } from '#lib/theme/tokens.stylex.ts';

import { TodoLoadState } from './todo-load-state.ts';

const styles = stylex.create({
  page: {
    display: 'grid',
    justifyItems: 'start',
    gap: space.lg,
  },
  back: {
    fontSize: text.small,
    color: colors.muted,
  },
  facts: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr',
    columnGap: space.lg,
    rowGap: space.xs,
    margin: 0,
  },
  term: {
    color: colors.muted,
  },
  detail: {
    margin: 0,
  },
});

export const TodoDetailPage = Html.component(TodoDetailPageLogic)
  .make({
    view: (h) =>
      h.section.attrs(stylex.attrs(styles.page)).children(
        h.a
          .attr('href', AppRoute.Todo.href())
          .attrs(stylex.attrs(styles.back))
          .children('Back to your todos'),
        TodoLoadState(h, {}),
        h.queries.todos.pipe(
          AsyncResult.value,
          Option.map((todos) =>
            findTodo(h.props.todoId)(todos).pipe(
              Option.match({
                onNone: () => h.h1.attrs(stylex.attrs(heading.page)).children(todoNotFoundTitle),
                onSome: ({ title, status, createdAt }) =>
                  h.div
                    .attrs(stylex.attrs(styles.page))
                    .children(
                      h.h1.attrs(stylex.attrs(heading.page)).children(title),
                      h.dl
                        .attrs(stylex.attrs(styles.facts))
                        .children(
                          h.dt.attrs(stylex.attrs(styles.term)).children('Status'),
                          h.dd.attrs(stylex.attrs(styles.detail)).children(status),
                          h.dt.attrs(stylex.attrs(styles.term)).children('Created'),
                          h.dd
                            .attrs(stylex.attrs(styles.detail))
                            .children(
                              h.time
                                .attr('datetime', DateTime.formatIso(createdAt))
                                .children(
                                  createdAt.pipe(
                                    DateTime.formatLocal({ dateStyle: 'long', timeStyle: 'short' }),
                                  ),
                                ),
                            ),
                        ),
                    ),
              }),
            ),
          ),
          Option.getOrNull,
        ),
      ),
  })
  .pipe(Component.provide(Todos.layer));
