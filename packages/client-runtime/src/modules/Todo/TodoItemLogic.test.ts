import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import { appRpcTestClient } from '@cave-stack/client-runtime/AppRpcTestClient';
import { InternalServerError } from '@cave-stack/contracts/lib/Errors';
import { TodoNotFound } from '@cave-stack/contracts/modules/Todo/Errors';
import { TodoId } from '@cave-stack/contracts/modules/Todo/Schemas';
import { assert, layer } from '@effect/vitest';
import { Effect, Layer } from 'effect';
import { Query } from 'effect/ui';
import { Story } from 'effect/ui/testing';

import { openTodo } from './Fixtures.ts';
import { SetTodoStatus, TodoItemEvents, TodoItemLogic, TodoItemMessage } from './TodoItemLogic.ts';

const errorId = '0193a1b2-0000-7000-8000-0000000000ff';

const missing = TodoId.make('00000000-0000-4000-8000-000000000000');

const MissingTodoBackendLayer = Layer.effect(
  AppRpcClient,
  appRpcTestClient({
    'Todo.SetStatus': ({ todoId }) => Effect.fail(TodoNotFound.make({ todoId })),
  }),
);

layer(
  SetTodoStatus.layer.pipe(
    Layer.provide(MissingTodoBackendLayer),
    Layer.provideMerge(Query.layer()),
  ),
)('TodoItemLogic', (it) => {
  it.effect('sets the status asked for and keeps a failure until the next try', () =>
    Effect.gen(function* () {
      const story = yield* Story.make(TodoItemLogic, { todo: openTodo });
      story
        .send(TodoItemMessage.ToggledDoneCheckbox({ status: 'Done' }))
        .expectExact(SetTodoStatus);
      assert.deepStrictEqual(story.pending[0]?.command.args, {
        todoId: openTodo.id,
        status: 'Done',
      });
      story.fail(SetTodoStatus, InternalServerError.make({ errorId }));
      assert.strictEqual(story.model._tag, 'Failed');
      story
        .send(TodoItemMessage.ToggledDoneCheckbox({ status: 'Done' }))
        .expectExact(SetTodoStatus);
      assert.strictEqual(story.model._tag, 'Idle');
      story.resolve(SetTodoStatus, undefined);
      assert.strictEqual(story.model._tag, 'Idle');
    }),
  );

  it.effect('leaves deleting to its list', () =>
    Effect.gen(function* () {
      const story = yield* Story.make(TodoItemLogic, { todo: openTodo });
      story
        .send(TodoItemMessage.ClickedDelete())
        .expectNone()
        .emitted(TodoItemEvents.RequestedDelete());
    }),
  );

  it.effect('treats a status change on a deleted todo as done', () =>
    Effect.gen(function* () {
      const result = yield* SetTodoStatus.make({ todoId: missing, status: 'Done' }).effect;
      assert.isUndefined(result);
    }),
  );
});
