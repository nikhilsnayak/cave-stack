import * as stylex from '@stylexjs/stylex';
import { Schema } from 'effect';
import { Head, Router, UiSchema } from 'effect/ui';
import { Html, HtmlHead } from 'effect/ui/html';

import { colors, fonts, layout, radii, space, text } from '#lib/theme/Tokens.stylex.ts';
import { TodoPage } from '#modules/Todo/TodoPage.ts';

import { AppRoute } from './Routes.ts';

const styles = stylex.create({
  shell: {
    minHeight: '100vh',
    color: colors.ink,
    backgroundColor: colors.page,
    fontFamily: fonts.sans,
    lineHeight: 1.5,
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
  },
  notFound: {
    display: 'grid',
    justifyItems: 'start',
    gap: space.sm,
  },
  heading: {
    fontSize: text.display,
    fontWeight: 800,
    lineHeight: 1,
    letterSpacing: '-0.04em',
  },
});

const AppMessage = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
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
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model, (route) => AppMessage.ChangedRoute({ route })),
  ],
  head: () => [Head.titleTemplate((title) => `${title} · CAVE Stack`), HtmlHead.lang('en')],
  view: (h, route) =>
    h.div.attrs(stylex.attrs(styles.shell)).children(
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
      h.main.attrs(stylex.attrs(styles.main)).children(
        AppRoute.match(route, {
          Todo: (todoRoute) => TodoPage(h, { key: AppRoute.printPath(todoRoute) }),
          NotFound: () =>
            h.section
              .attrs(stylex.attrs(styles.notFound))
              .children(
                h.h1.attrs(stylex.attrs(styles.heading)).children('Page not found'),
                h.a.attr('href', AppRoute.Todo.href()).children('Back to your todos'),
              ),
        }),
      ),
    ),
});
