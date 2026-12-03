import { Route } from 'effect/ui';

export const AppRoute = Route.union({
  Todo: Route.make('/'),
  NotFound: Route.make('/*'),
});
