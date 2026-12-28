import { TodoFilter } from '@cave-stack/client-runtime/modules/todo/todo-page-logic';
import { TodoId } from '@cave-stack/contracts/modules/todo/schemas';
import { Effect, Schema } from 'effect';
import { Route } from 'effect/ui';

export const AppRoute = Route.union({
  Todo: Route.make('/', {
    search: { status: TodoFilter.pipe(Schema.withDecodingDefaultKey(Effect.succeed('All'))) },
  }),
  TodoDetail: Route.make('/todos/:todoId', { params: { todoId: TodoId } }),
  NotFound: Route.make('/*'),
});
