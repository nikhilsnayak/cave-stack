import { TodoId } from '@cave-stack/contracts/modules/todo/schemas';
import { assert, layer } from '@effect/vitest';
import { Array, Effect, Layer } from 'effect';
import { SecureRandom } from 'effect/crypto';

import { LocalD1Layer } from '#lib/db/local-d1.ts';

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

  it.effect('deletes a todo, and reports one that is already gone', () =>
    Effect.gen(function* () {
      const todos = yield* TodoService;
      const todo = yield* todos.create('Delete me');
      yield* todos.remove(todo.id);
      const listed = yield* todos.list;
      assert.isFalse(Array.some(listed, ({ id }) => id === todo.id));
      const again = yield* todos.remove(todo.id).pipe(Effect.flip);
      assert.strictEqual(again._tag, 'TodoNotFound');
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
