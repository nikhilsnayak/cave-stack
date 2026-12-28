import { TodoFilter } from '@cave-stack/client-runtime/modules/todo/todo-page-logic';
import * as stylex from '@stylexjs/stylex';
import { Predicate, Schema } from 'effect';
import { Command, Component, Head, Router, UiSchema } from 'effect/ui';
import { Html, HtmlHead } from 'effect/ui/html';

import { heading } from '#lib/theme/controls.ts';
import { colors, fonts, layout, radii, space, text } from '#lib/theme/tokens.stylex.ts';
import { TodoPage } from '#modules/todo/todo-page.ts';

import { AppRoute } from './routes.ts';

const TodoDetailPage = Component.lazy('TodoDetailPage', () =>
  import('#modules/todo/todo-detail-page.ts').then((module) => module.TodoDetailPage),
);

const styles = stylex.create({
  skipLink: {
    position: 'absolute',
    top: space.xs,
    left: space.xs,
    paddingBlock: space.xs,
    paddingInline: space.md,
    borderRadius: radii.control,
    color: colors.accentInk,
    backgroundColor: colors.accent,
    transform: { default: 'translateY(-200%)', ':focus': 'none' },
  },
  header: {
    maxWidth: layout.column,
    marginInline: 'auto',
    paddingInline: space.md,
    paddingTop: space.lg,
  },
  brand: {
    display: 'inline-flex',
    alignItems: 'baseline',
    gap: space.xxs,
    color: colors.ink,
    textDecorationLine: 'none',
  },
  mark: {
    width: '1.5rem',
    height: '1.5rem',
    alignSelf: 'center',
    marginInlineEnd: space.xxs,
    borderRadius: radii.control,
  },
  cave: {
    fontSize: text.lead,
    fontWeight: 800,
    letterSpacing: '-0.02em',
  },
  stack: {
    fontFamily: fonts.wordmark,
    fontSize: text.lead,
    fontStyle: 'italic',
  },
  main: {
    maxWidth: layout.column,
    marginInline: 'auto',
    paddingInline: space.md,
    paddingTop: space.xl,
    paddingBottom: space.xxl,
    outlineStyle: 'none',
  },
  notFound: {
    display: 'grid',
    justifyItems: 'start',
    gap: space.sm,
  },
});

const NotFoundPage = Html.component({
  name: 'NotFoundPage',
  model: Schema.Null,
  message: Schema.Never,
}).make({
  init: () => null,
  update: () => null,
  head: () => [Head.title('Page not found')],
  view: (h) =>
    h.section
      .attrs(stylex.attrs(styles.notFound))
      .children(
        h.h1.attrs(stylex.attrs(heading.page)).children('Page not found'),
        h.a.attr('href', AppRoute.Todo.href()).children('Back to your todos'),
      ),
});

const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
  RequestedFilterChangeTodoPage: { route: AppRoute.cases.Todo, filter: TodoFilter },
});

export const App = Html.component({
  name: 'App',
  props: Schema.Struct({ route: AppRoute }),
  model: AppRoute,
  message: AppMessage,
}).make({
  init: ({ props }) => props.route,
  update: {
    ChangedRoute: (_, { route }) => route,

    RequestedFilterChangeTodoPage: ($, { route, filter }) =>
      $.run(
        Router.patchSearch(AppRoute, route, { status: filter }, { history: 'push' }).pipe(
          Command.asNoop,
        ),
      ),
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model, (route) => AppMessage.ChangedRoute({ route })),
  ],
  head: () => [
    Head.title('CAVE Stack'),
    Head.titleTemplate((title) => `${title} · CAVE Stack`),
    HtmlHead.lang('en'),
  ],
  view: (h, route) =>
    h.div.children(
      h.a
        .attr('href', '#main')
        // The router only scrolls for a hash link. The browser also moves focus.
        .attr('rel', 'external')
        .attrs(stylex.attrs(styles.skipLink))
        .children('Skip to content'),
      h.header.attrs(stylex.attrs(styles.header)).children(
        h.a
          .attr('href', AppRoute.Todo.href())
          .attrs(stylex.attrs(styles.brand))
          .children(
            h.img.attr('src', '/favicon.png').attr('alt', '').attrs(stylex.attrs(styles.mark)),
            h.span.attrs(stylex.attrs(styles.cave)).children('CAVE'),
            h.span.attrs(stylex.attrs(styles.stack)).children('Stack'),
          ),
      ),
      h.main
        .id('main')
        .attr('tabindex', '-1')
        .attrs(stylex.attrs(styles.main))
        .children(
          AppRoute.match(route, {
            Todo: (todoRoute) =>
              TodoPage(h, {
                key: AppRoute.printPath(todoRoute),
                props: { filter: todoRoute.search.status },
                onEmit: {
                  RequestedFilterChange: ({ filter }) =>
                    AppMessage.RequestedFilterChangeTodoPage({ route: todoRoute, filter }),
                },
              }),
            TodoDetail: (detailRoute) =>
              TodoDetailPage(h, {
                key: AppRoute.printPath(detailRoute),
                props: { todoId: detailRoute.params.todoId },
                fallback: (result) =>
                  Predicate.isTagged(result, 'Failure')
                    ? h.p
                        .attr('role', 'alert')
                        .children(
                          "This page couldn't load. ",
                          h.a
                            .attr('href', AppRoute.print(detailRoute))
                            .attr('rel', 'external')
                            .children('Reload'),
                        )
                    : h.p.attr('role', 'status').children('Loading…'),
              }),
            NotFound: () => NotFoundPage(h, {}),
          }),
        ),
    ),
});
