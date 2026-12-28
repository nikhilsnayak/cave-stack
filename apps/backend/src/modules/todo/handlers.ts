import { TodoRpcs } from '@cave-stack/contracts/modules/todo/rpcs';
import { Effect, Layer } from 'effect';

import { TodoService } from './todo-service.ts';

export const TodoHandlersLayer = TodoRpcs.toLayer(
  Effect.gen(function* () {
    const todoService = yield* TodoService;

    return TodoRpcs.of({
      'Todo.List': () => todoService.list,
      'Todo.Create': ({ title }) => todoService.create(title),
      'Todo.SetStatus': ({ todoId, status }) => todoService.setStatus(todoId, status),
      'Todo.Delete': ({ todoId }) => todoService.remove(todoId),
    });
  }),
).pipe(Layer.provide(TodoService.layer));
