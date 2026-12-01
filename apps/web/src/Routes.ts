import { Route } from '@effect/ui';

export const AppRoute = Route.union({
  Todos: Route.make('/'),
  NotFound: Route.make('/*'),
});

export const homeUrl = AppRoute.print(AppRoute.Todos());
