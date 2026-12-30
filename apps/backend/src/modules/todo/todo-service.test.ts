import { openTodosLimit, TodoId } from '@cave-stack/contracts/modules/todo/schemas';
import { assert, layer } from '@effect/vitest';
import { Array, Effect, Layer, Ref } from 'effect';
import { SecureRandom } from 'effect/crypto';

import { LocalD1Layer } from '#lib/db/local-d1.ts';
import { SqlBatch } from '#lib/db/sql-batch.ts';

import { TodoService } from './todo-service.ts';

const missing = TodoId.make('00000000-0000-4000-8000-000000000000');

const TestLayer = TodoService.layer.pipe(
  Layer.provide([LocalD1Layer, SecureRandom.layerWebCrypto]),
);

layer(TestLayer)('TodoService', (it) => {
  it.effect('lists todos newest first', () =>
    Effect.gen(function* () {
      const todos = yield* TodoService;
      const first = yield* todos.create('Write the README');
      const second = yield* todos.create('Ship it');
      const listed = yield* todos.list;
      const ids = Array.map(listed, ({ id }) => id);
      assert.deepStrictEqual(
        Array.filter(ids, (id) => id === first.id || id === second.id),
        [second.id, first.id],
      );
      assert.strictEqual(second.status, 'Open');
    }),
  );

  it.effect('sets the status asked for, however often it is sent', () =>
    Effect.gen(function* () {
      const todos = yield* TodoService;
      const todo = yield* todos.create('Finish me');
      yield* todos.setStatus(todo.id, 'Done');
      const done = yield* todos.setStatus(todo.id, 'Done');
      assert.strictEqual(done.status, 'Done');
      const reopened = yield* todos.setStatus(todo.id, 'Open');
      assert.strictEqual(reopened.status, 'Open');
    }),
  );

  it.effect('deletes a todo, however often it is sent', () =>
    Effect.gen(function* () {
      const todos = yield* TodoService;
      const todo = yield* todos.create('Delete me');
      yield* todos.remove(todo.id);
      yield* todos.remove(todo.id);
      const listed = yield* todos.list;
      assert.isFalse(Array.some(listed, ({ id }) => id === todo.id));
    }),
  );

  it.effect('reports a missing todo when setting its status', () =>
    Effect.gen(function* () {
      const todos = yield* TodoService;
      const failure = yield* todos.setStatus(missing, 'Done').pipe(Effect.flip);
      assert.strictEqual(failure._tag, 'TodoNotFound');
    }),
  );
});

const createOpenTodos = Effect.fnUntraced(function* (count: number) {
  const todos = yield* TodoService;

  return yield* Effect.forEach(
    Array.makeBy(count, (index) => `Todo ${index}`),
    todos.create,
    { concurrency: 1 },
  );
});

const serviceInterruptedOnceBy = Effect.fnUntraced(function* <E>(
  otherRequest: Effect.Effect<unknown, E>,
) {
  const batch = yield* SqlBatch;
  const requestOnce = yield* Ref.make(otherRequest.pipe(Effect.asVoid, Effect.orDie));

  return yield* TodoService.make.pipe(
    Effect.provideService(SqlBatch, {
      read: (reads) =>
        batch
          .read(reads)
          .pipe(Effect.tap(() => requestOnce.pipe(Ref.getAndSet(Effect.void), Effect.flatten))),
    }),
  );
});

const LimitTestLayer = Layer.mergeAll(TodoService.layer, SqlBatch.layer).pipe(
  Layer.provideMerge(Layer.mergeAll(LocalD1Layer, SecureRandom.layerWebCrypto)),
);

layer(LimitTestLayer, { buildPerTest: true })('TodoService near the open limit', (it) => {
  it.effect('refuses a new todo when another request takes the last place first', () =>
    Effect.gen(function* () {
      const todos = yield* TodoService;
      yield* createOpenTodos(openTodosLimit - 1);
      const slower = yield* serviceInterruptedOnceBy(todos.create('Faster'));
      const refused = yield* slower.create('Slower').pipe(Effect.flip);
      assert.strictEqual(refused._tag, 'OpenTodosLimitReached');
      const listed = yield* todos.list;
      assert.strictEqual(listed.length, openTodosLimit);
      assert.isFalse(Array.some(listed, ({ title }) => title === 'Slower'));
    }),
  );

  it.effect('refuses to reopen a todo when another request takes the last place first', () =>
    Effect.gen(function* () {
      const todos = yield* TodoService;
      const done = yield* todos.create('Reopen me');
      yield* todos.setStatus(done.id, 'Done');
      yield* createOpenTodos(openTodosLimit - 1);
      const slower = yield* serviceInterruptedOnceBy(todos.create('Faster'));
      const refused = yield* slower.setStatus(done.id, 'Open').pipe(Effect.flip);
      assert.strictEqual(refused._tag, 'OpenTodosLimitReached');
    }),
  );

  it.effect('says that a todo is missing when another request deletes it first', () =>
    Effect.gen(function* () {
      const todos = yield* TodoService;
      const todo = yield* todos.create('Delete me');
      const slower = yield* serviceInterruptedOnceBy(todos.remove(todo.id));
      const refused = yield* slower.setStatus(todo.id, 'Done').pipe(Effect.flip);
      assert.strictEqual(refused._tag, 'TodoNotFound');
    }),
  );
});
