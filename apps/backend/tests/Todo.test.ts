import { TodoId } from '@cave-stack/contracts/modules/Todo';
import { assert, layer } from '@effect/vitest';
import { Effect } from 'effect';

import { BackendClient } from './support/Backend.ts';

const missing = TodoId.make('00000000-0000-4000-8000-000000000000');

layer(BackendClient.layer, { timeout: 60_000, excludeTestServices: true })('Todo', (it) => {
  it.effect('lists todos newest first', () =>
    Effect.gen(function* () {
      const client = yield* BackendClient;
      const first = yield* client['Todo.Create']({ title: 'Write the README' });
      const second = yield* client['Todo.Create']({ title: 'Ship it' });
      const todos = yield* client['Todo.List']();
      const ids = todos.map(({ id }) => id);
      assert.isBelow(ids.indexOf(second.id), ids.indexOf(first.id));
      assert.strictEqual(second.status, 'open');
    }),
  );

  it.effect('sets the status asked for, however often it is sent', () =>
    Effect.gen(function* () {
      const client = yield* BackendClient;
      const todo = yield* client['Todo.Create']({ title: 'Finish me' });
      yield* client['Todo.SetStatus']({ todoId: todo.id, status: 'done' });
      const done = yield* client['Todo.SetStatus']({ todoId: todo.id, status: 'done' });
      assert.strictEqual(done.status, 'done');
      const reopened = yield* client['Todo.SetStatus']({ todoId: todo.id, status: 'open' });
      assert.strictEqual(reopened.status, 'open');
    }),
  );

  it.effect('deletes a todo, and reports one that is already gone', () =>
    Effect.gen(function* () {
      const client = yield* BackendClient;
      const todo = yield* client['Todo.Create']({ title: 'Delete me' });
      yield* client['Todo.Delete']({ todoId: todo.id });
      const todos = yield* client['Todo.List']();
      assert.isFalse(todos.some(({ id }) => id === todo.id));
      const again = yield* client['Todo.Delete']({ todoId: todo.id }).pipe(Effect.flip);
      assert.strictEqual(again._tag, 'TodoNotFound');
    }),
  );

  it.effect('reports a missing todo when setting its status', () =>
    Effect.gen(function* () {
      const client = yield* BackendClient;
      const failure = yield* client['Todo.SetStatus']({ todoId: missing, status: 'done' }).pipe(
        Effect.flip,
      );
      assert.strictEqual(failure._tag, 'TodoNotFound');
    }),
  );
});
