import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import { appRpcTestClient } from '@cave-stack/client-runtime/AppRpcTestClient';
import { doneTodo, openTodo } from '@cave-stack/client-runtime/modules/Todo/Fixtures';
import { InternalServerError } from '@cave-stack/contracts/lib/Errors';
import { type Todo, TodoId } from '@cave-stack/contracts/modules/Todo/Schemas';
import { assert, layer } from '@effect/vitest';
import { Context, Deferred, Effect, Layer, Ref } from 'effect';
import { Router } from 'effect/ui';
import { HtmlLocator, HtmlPlay } from 'effect/ui/html/testing';
import { Locator, TestHost } from 'effect/ui/testing';

import { App } from './App.ts';
import { AppRoute } from './Routes.ts';

const newTodoId = TodoId.make('0193a1b2-0000-7000-8000-000000000003');

const TodoBackend = Layer.effect(
  AppRpcClient,
  Effect.gen(function* () {
    const stored = yield* Ref.make<ReadonlyArray<Todo>>([openTodo, doneTodo]);
    return yield* appRpcTestClient({
      'Todo.List': () => Ref.get(stored),
      'Todo.Create': ({ title }) => {
        const todo: Todo = { ...openTodo, id: newTodoId, title };
        return Ref.update(stored, (todos) => [todo, ...todos]).pipe(Effect.as(todo));
      },
      'Todo.SetStatus': ({ todoId, status }) =>
        Ref.modify(stored, (todos) => {
          const updated = todos.map((todo) => (todo.id === todoId ? { ...todo, status } : todo));
          const todo = updated.find(({ id }) => id === todoId) ?? openTodo;
          return [todo, updated] as const;
        }),
      'Todo.Delete': ({ todoId }) =>
        Ref.update(stored, (todos) => todos.filter(({ id }) => id !== todoId)),
    });
  }),
);

const AppTest = (url: string) =>
  Layer.mergeAll(Router.memory({ routes: AppRoute, url }), TodoBackend).pipe(
    Layer.provideMerge(TestHost.layer()),
  );

const todoList = HtmlLocator.role('list', { name: 'Todos' });

layer(AppTest(AppRoute.Todo.href()), { buildPerTest: true })('App', (it) => {
  it.effect('adds, completes and deletes todos', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
      assert.strictEqual(play.root.head().title, 'Todos · CAVE Stack');
      yield* play.expect(Locator.text('1 left')).toExist();

      yield* play.type(HtmlLocator.role('textbox', { name: 'Todo' }), 'Ship it');
      yield* play.click(HtmlLocator.role('button', { name: 'Add' }));
      yield* play.expect(HtmlLocator.role('checkbox', { name: 'Ship it' })).toExist();
      yield* play.expect(Locator.text('2 left')).toExist();

      yield* play.click(HtmlLocator.role('checkbox', { name: 'Ship it' }));
      yield* play.expect(HtmlLocator.role('checkbox', { name: 'Ship it' })).toBeChecked();
      yield* play.expect(Locator.text('1 left')).toExist();

      yield* play.click(HtmlLocator.role('button', { name: `Delete ${openTodo.title}` }));
      yield* play.expect(HtmlLocator.role('checkbox', { name: openTodo.title })).toBeAbsent();
      yield* play.expect(todoList).toExist();
    }),
  );
});

layer(AppTest('/missing'), { buildPerTest: true })('App on an unknown path', (it) => {
  it.effect('offers a way back to the todos', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
      yield* play
        .expect(HtmlLocator.role('link', { name: 'Back to your todos' }))
        .toHaveAttribute('href', AppRoute.Todo.href());
    }),
  );
});

class DeleteGate extends Context.Service<DeleteGate, Deferred.Deferred<void>>()(
  '@cave-stack/web/App.test/DeleteGate',
) {
  static readonly layer = Layer.effect(this, Deferred.make<void>());
}

const deleteErrorId = '0193a1b2-0000-7000-8000-0000000000fe';

const FailingDeleteBackend = Layer.effect(
  AppRpcClient,
  Effect.gen(function* () {
    const gate = yield* DeleteGate;
    return yield* appRpcTestClient({
      'Todo.List': () => Effect.succeed([openTodo, doneTodo]),
      'Todo.Delete': () =>
        Deferred.await(gate).pipe(
          Effect.andThen(Effect.fail(new InternalServerError({ errorId: deleteErrorId }))),
        ),
    });
  }),
);

layer(
  Layer.mergeAll(
    Router.memory({ routes: AppRoute, url: AppRoute.Todo.href() }),
    FailingDeleteBackend,
  ).pipe(Layer.provideMerge(DeleteGate.layer), Layer.provideMerge(TestHost.layer())),
  { buildPerTest: true },
)('App when a delete fails', (it) => {
  it.effect('hides the todo while it is deleted and brings it back', () =>
    Effect.gen(function* () {
      const gate = yield* DeleteGate;
      const row = HtmlLocator.role('checkbox', { name: openTodo.title });
      const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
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
