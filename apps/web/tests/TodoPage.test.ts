import { TodoItemEvents } from '@cave-stack/client-runtime/modules/Todo/TodoItemLogic';
import { RefetchTodos } from '@cave-stack/client-runtime/modules/Todo/TodoPageLogic';
import {
  CreateTodo,
  DeleteTodo,
  SetTodoStatus,
  Todos,
} from '@cave-stack/client-runtime/modules/Todo/Todos';
import { InternalServerError } from '@cave-stack/contracts/InternalServerError';
import { assert, describe, it, layer } from '@effect/vitest';
import { Context, Deferred, Effect, Layer } from 'effect';
import { HtmlLocator, HtmlPlay, HtmlScene } from 'effect/ui/html/testing';
import { Locator, TestHost } from 'effect/ui/testing';

import { TodoItem } from '#modules/Todo/TodoItem.ts';
import { TodoPage } from '#modules/Todo/TodoPage.ts';

import { doneTodo, openTodo } from './support/todos.ts';

const unexpected = new Error('Unexpected command.');

const deleteErrorId = '0193a1b2-0000-7000-8000-0000000000fe';

describe('TodoPage', () => {
  it.effect('lists todos and counts the open ones', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(TodoPage, {});
      s.expect(HtmlLocator.role('status'))
        .toHaveText('Loading todos…')
        .loaded('todos', [openTodo, doneTodo])
        .expect(HtmlLocator.role('list', { name: 'Todos' }))
        .toExist()
        .expect(Locator.text('1 left'))
        .toExist();
    }),
  );

  it.effect('says when there is nothing to do', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(TodoPage, {});
      s.loaded('todos', []).expect(Locator.text('Nothing to do. Add a todo above.')).toExist();
    }),
  );

  it.effect('offers a retry when the todos fail to load', () =>
    Effect.gen(function* () {
      const errorId = '0193a1b2-0000-7000-8000-0000000000ff';
      const s = yield* HtmlScene.make(TodoPage, {});
      s.loadFailed('todos', new InternalServerError({ errorId }))
        .expect(HtmlLocator.role('alert'))
        .toHaveText(`Something went wrong on our side. Reference ${errorId}.Try again`)
        .click(HtmlLocator.role('button', { name: 'Try again' }))
        .expectExact(RefetchTodos)
        .resolve(RefetchTodos, undefined);
    }),
  );

  it.effect('deletes the todo a row asks to delete', () =>
    Effect.gen(function* () {
      const s = yield* HtmlScene.make(TodoPage, {});
      s.loaded('todos', [openTodo, doneTodo])
        .childEmit(TodoItem, openTodo.id, TodoItemEvents.RequestedDelete())
        .expectExact(DeleteTodo);
      assert.deepStrictEqual(s.pending[0]?.command.args, { todoId: openTodo.id });
      s.resolve(DeleteTodo, undefined);
    }),
  );
});

class DeleteGate extends Context.Service<DeleteGate, Deferred.Deferred<void>>()(
  '@cave-stack/web/tests/DeleteGate',
) {
  static readonly layer = Layer.effect(this, Deferred.make<void>());
}

const FailingDeleteTodo = DeleteTodo.toLayer(
  Effect.gen(function* () {
    const gate = yield* DeleteGate;
    return () =>
      Deferred.await(gate).pipe(
        Effect.andThen(Effect.fail(new InternalServerError({ errorId: deleteErrorId }))),
      );
  }),
);

layer(
  Layer.mergeAll(
    Todos.toLayer(Effect.succeed(() => Effect.succeed([openTodo, doneTodo]))),
    CreateTodo.toLayer(Effect.succeed(() => Effect.die(unexpected))),
    SetTodoStatus.toLayer(Effect.succeed(() => Effect.die(unexpected))),
    FailingDeleteTodo,
  ).pipe(Layer.provideMerge(DeleteGate.layer), Layer.provideMerge(TestHost.layer())),
  { buildPerTest: true },
)('TodoPage deletes', (it) => {
  it.effect('hides a todo while it is deleted and brings it back if the delete fails', () =>
    Effect.gen(function* () {
      const gate = yield* DeleteGate;
      const row = HtmlLocator.role('checkbox', { name: openTodo.title });
      const play = yield* HtmlPlay.make(TodoPage, {});
      yield* play.expect(row).toExist();
      yield* play.click(HtmlLocator.role('button', { name: `Delete ${openTodo.title}` }));
      yield* play.expect(row).toBeAbsent();
      yield* play.expect(Locator.text('0 left')).toExist();
      yield* Deferred.succeed(gate, undefined);
      yield* play.expect(row).toExist();
      yield* play
        .expect(HtmlLocator.role('alert'))
        .toHaveText(
          `Couldn't delete "${openTodo.title}". Something went wrong on our side. Reference ${deleteErrorId}.`,
        );
    }),
  );
});
