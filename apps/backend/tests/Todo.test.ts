import { TodoId } from '@cave-stack/contracts/modules/Todo';
import { assert, layer } from '@effect/vitest';
import { Effect, Layer } from 'effect';
import { SecureRandom } from 'effect/crypto';

import { SqliteDbLayer } from '#internal/lib/db/SqliteDb.ts';
import { TodoService } from '#modules/Todo/TodoService.ts';

const missing = TodoId.make('00000000-0000-4000-8000-000000000000');

const TestLayer = TodoService.layer.pipe(
  Layer.provide([SqliteDbLayer, SecureRandom.layerWebCrypto]),
);

layer(TestLayer, { buildPerTest: true })('TodoService', (it) => {
  it.effect('lists todos newest first', () =>
    Effect.gen(function* () {
      const todos = yield* TodoService;
      const first = yield* todos.create('Write the README');
      const second = yield* todos.create('Ship it');
      const listed = yield* todos.list;
      assert.deepStrictEqual(
        listed.map(({ id }) => id),
        [second.id, first.id],
      );
      assert.strictEqual(second.status, 'open');
    }),
  );

  it.effect('sets the status asked for, however often it is sent', () =>
    Effect.gen(function* () {
      const todos = yield* TodoService;
      const todo = yield* todos.create('Finish me');
      yield* todos.setStatus(todo.id, 'done');
      const done = yield* todos.setStatus(todo.id, 'done');
      assert.strictEqual(done.status, 'done');
      const reopened = yield* todos.setStatus(todo.id, 'open');
      assert.strictEqual(reopened.status, 'open');
    }),
  );

  it.effect('deletes a todo, and reports one that is already gone', () =>
    Effect.gen(function* () {
      const todos = yield* TodoService;
      const todo = yield* todos.create('Delete me');
      yield* todos.remove(todo.id);
      const listed = yield* todos.list;
      assert.deepStrictEqual(listed, []);
      const again = yield* todos.remove(todo.id).pipe(Effect.flip);
      assert.strictEqual(again._tag, 'TodoNotFound');
    }),
  );

  it.effect('reports a missing todo when setting its status', () =>
    Effect.gen(function* () {
      const todos = yield* TodoService;
      const failure = yield* todos.setStatus(missing, 'done').pipe(Effect.flip);
      assert.strictEqual(failure._tag, 'TodoNotFound');
    }),
  );
});
