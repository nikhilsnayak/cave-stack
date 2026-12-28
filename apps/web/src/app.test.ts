import { AppRpcClient } from '@cave-stack/client-runtime/app-rpc-client';
import { appRpcTestClient } from '@cave-stack/client-runtime/app-rpc-test-client';
import { doneTodo, openTodo, serverError } from '@cave-stack/client-runtime/modules/todo/fixtures';
import { TodoId, type Todo } from '@cave-stack/contracts/modules/todo/schemas';
import { assert, layer } from '@effect/vitest';
import { Array, Context, Effect, Latch, Layer, Option, Ref } from 'effect';
import { Router, UiStruct } from 'effect/ui';
import { HtmlLocator, HtmlPlay } from 'effect/ui/html/testing';
import { Locator, TestHost } from 'effect/ui/testing';

import { App } from './app.ts';
import { AppRoute } from './routes.ts';

const newTodoId = TodoId.make('0193a1b2-0000-7000-8000-000000000003');

const TodoBackendLayer = Layer.effect(
  AppRpcClient,
  Effect.gen(function* () {
    const stored = yield* Ref.make<ReadonlyArray<Todo>>([openTodo, doneTodo]);

    return yield* appRpcTestClient({
      'Todo.List': () => Ref.get(stored),
      'Todo.Create': ({ title }) => {
        const todo = UiStruct.evolve(openTodo, { id: newTodoId, title });
        return Ref.update(stored, (todos) => [todo, ...todos]).pipe(Effect.as(todo));
      },
      'Todo.SetStatus': ({ todoId, status }) =>
        Ref.modify(stored, (todos) => {
          const updated = Array.map(todos, (todo) =>
            todo.id === todoId ? UiStruct.evolve(todo, { status }) : todo,
          );
          const todo = Array.findFirst(updated, ({ id }) => id === todoId).pipe(
            Option.getOrElse(() => openTodo),
          );
          return [todo, updated] as const;
        }),
      'Todo.Delete': ({ todoId }) =>
        Ref.update(
          stored,
          Array.filter(({ id }) => id !== todoId),
        ),
    });
  }),
);

function AppTestLayer(url: string) {
  return Layer.mergeAll(Router.memory({ routes: AppRoute, url }), TodoBackendLayer).pipe(
    Layer.provideMerge(TestHost.layer()),
  );
}

const todoList = HtmlLocator.role('list', { name: 'Todos' });

layer(AppTestLayer(AppRoute.Todo.href()), { buildPerTest: true })('App', (it) => {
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

layer(AppTestLayer(AppRoute.Todo.href({ search: { status: 'Open' } })), { buildPerTest: true })(
  'App filtered to open todos',
  (it) => {
    it.effect('saves a todo that leaves the list when it is ticked', () =>
      Effect.gen(function* () {
        const router = yield* Router.Router;
        const row = HtmlLocator.role('checkbox', { name: openTodo.title });
        const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
        yield* play.expect(HtmlLocator.role('checkbox', { name: doneTodo.title })).toBeAbsent();
        yield* play.click(row);
        yield* play.expect(row).toBeAbsent();
        yield* play.expect(Locator.text('Nothing left to do.')).toExist();

        yield* play.click(HtmlLocator.role('button', { name: 'Done' }));
        yield* play.expect(row).toBeChecked();
        assert.strictEqual(router.location().url, '/?status=Done');

        yield* play.click(HtmlLocator.role('button', { name: 'All' }));
        yield* play.expect(HtmlLocator.role('checkbox', { name: doneTodo.title })).toExist();
        assert.strictEqual(router.location().url, '/');
      }),
    );
  },
);

layer(AppTestLayer(AppRoute.Todo.href()), { buildPerTest: true })('App on a todo', (it) => {
  it.effect('opens a todo from the list and titles the page after it', () =>
    Effect.gen(function* () {
      const router = yield* Router.Router;
      const url = AppRoute.TodoDetail.href({ params: { todoId: openTodo.id } });
      const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
      yield* play
        .expect(HtmlLocator.role('link', { name: openTodo.title }))
        .toHaveAttribute('href', url);
      yield* router.navigate(url);
      yield* play.expect(HtmlLocator.role('heading', { name: openTodo.title })).toExist();
      assert.strictEqual(play.root.head().title, `${openTodo.title} · CAVE Stack`);

      yield* router.navigate('/todos/not-an-id');
      yield* play.expect(HtmlLocator.role('heading', { name: 'Page not found' })).toExist();
    }),
  );
});

layer(AppTestLayer('/missing'), { buildPerTest: true })('App on an unknown path', (it) => {
  it.effect('is titled and offers a way back to the todos', () =>
    Effect.gen(function* () {
      const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
      assert.strictEqual(play.root.head().title, 'Page not found · CAVE Stack');
      yield* play
        .expect(HtmlLocator.role('link', { name: 'Back to your todos' }))
        .toHaveAttribute('href', AppRoute.Todo.href());
    }),
  );
});

class ResponseGate extends Context.Service<ResponseGate, Latch.Latch>()(
  '@cave-stack/web/app.test/ResponseGate',
) {
  static readonly layer = Layer.effect(this, Latch.make());
}

const SlowSaveBackendLayer = Layer.effect(
  AppRpcClient,
  Effect.gen(function* () {
    const gate = yield* ResponseGate;
    const stored = yield* Ref.make(openTodo);

    return yield* appRpcTestClient({
      'Todo.List': () => Ref.get(stored).pipe(Effect.map(Array.of)),
      'Todo.Create': ({ title }) =>
        gate.await.pipe(Effect.as(UiStruct.evolve(openTodo, { id: newTodoId, title }))),
      'Todo.SetStatus': ({ status }) =>
        gate.await.pipe(Effect.andThen(Ref.updateAndGet(stored, UiStruct.evolve({ status })))),
    });
  }),
);

layer(
  Layer.mergeAll(
    Router.memory({ routes: AppRoute, url: AppRoute.Todo.href() }),
    SlowSaveBackendLayer,
  ).pipe(Layer.provideMerge(ResponseGate.layer), Layer.provideMerge(TestHost.layer())),
  { buildPerTest: true },
)('App when a save is slow', (it) => {
  it.effect('leaves the page once the save finishes', () =>
    Effect.gen(function* () {
      const router = yield* Router.Router;
      const gate = yield* ResponseGate;
      const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
      const url = AppRoute.TodoDetail.href({ params: { todoId: openTodo.id } });
      yield* play.click(HtmlLocator.role('checkbox', { name: openTodo.title }));
      const outcome = yield* router.navigate(url);
      assert.strictEqual(outcome, 'blocked');
      assert.strictEqual(router.location().url, AppRoute.Todo.href());
      yield* play.expect(Locator.text('Saving…')).toExist();
      yield* gate.open;
      yield* play.expect(HtmlLocator.role('heading', { name: openTodo.title })).toExist();
      assert.strictEqual(router.location().url, url);
      yield* play.expect(Locator.text('Done')).toExist();
    }),
  );

  it.effect('leaves the page once a new todo is added', () =>
    Effect.gen(function* () {
      const router = yield* Router.Router;
      const gate = yield* ResponseGate;
      const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
      yield* play.type(HtmlLocator.role('textbox', { name: 'Todo' }), 'Ship it');
      yield* play.click(HtmlLocator.role('button', { name: 'Add' }));
      const outcome = yield* router.navigate(
        AppRoute.TodoDetail.href({ params: { todoId: openTodo.id } }),
      );
      assert.strictEqual(outcome, 'blocked');
      yield* gate.open;
      yield* play.expect(HtmlLocator.role('heading', { name: openTodo.title })).toExist();
    }),
  );
});

const FailingDeleteBackendLayer = Layer.effect(
  AppRpcClient,
  Effect.gen(function* () {
    const gate = yield* ResponseGate;

    return yield* appRpcTestClient({
      'Todo.List': () => Effect.succeed([openTodo, doneTodo]),
      'Todo.Delete': () => gate.await.pipe(Effect.andThen(Effect.fail(serverError))),
    });
  }),
);

layer(
  Layer.mergeAll(
    Router.memory({ routes: AppRoute, url: AppRoute.Todo.href() }),
    FailingDeleteBackendLayer,
  ).pipe(Layer.provideMerge(ResponseGate.layer), Layer.provideMerge(TestHost.layer())),
  { buildPerTest: true },
)('App when a delete fails', (it) => {
  it.effect('brings the todo back and stays on the page to explain', () =>
    Effect.gen(function* () {
      const router = yield* Router.Router;
      const gate = yield* ResponseGate;
      const row = HtmlLocator.role('checkbox', { name: openTodo.title });
      const play = yield* HtmlPlay.make(App, Router.props(AppRoute));
      yield* play.expect(row).toExist();
      yield* play.click(HtmlLocator.role('button', { name: `Delete ${openTodo.title}` }));
      yield* play.expect(row).toBeAbsent();
      yield* play.expect(Locator.text('0 left')).toExist();
      yield* router.navigate(AppRoute.TodoDetail.href({ params: { todoId: doneTodo.id } }));
      yield* gate.open;
      yield* play.expect(row).toExist();
      assert.strictEqual(router.location().url, AppRoute.Todo.href());
      yield* play
        .expect(HtmlLocator.role('alert'))
        .toHaveText(
          `Couldn't delete "${openTodo.title}". Something went wrong on our side. Reference ${serverError.errorId}.`,
        );
    }),
  );
});
