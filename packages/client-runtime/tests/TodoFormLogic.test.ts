import { InternalServerError } from '@cave-stack/contracts/InternalServerError';
import { assert, describe, it } from '@effect/vitest';
import { Effect } from 'effect';
import { Story } from 'effect/ui/testing';

import { TodoFormLogic, TodoFormMessage } from '#modules/Todo/TodoFormLogic.ts';
import { CreateTodo } from '#modules/Todo/Todos.ts';

import { openTodo } from './support/todos.ts';

const errorId = '0193a1b2-0000-7000-8000-0000000000ff';

describe('TodoFormLogic', () => {
  it.effect('refuses a blank title', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoFormLogic, {});
      s.send(TodoFormMessage.UpdatedTitle({ title: '   ' }))
        .send(TodoFormMessage.RequestedCreateTodo())
        .expectNone();
      assert.strictEqual(s.model.submission._tag, 'Idle');
    }),
  );

  it.effect('creates a todo with the trimmed title and starts over', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoFormLogic, {});
      s.send(TodoFormMessage.UpdatedTitle({ title: `  ${openTodo.title} ` }))
        .send(TodoFormMessage.RequestedCreateTodo())
        .expectExact(CreateTodo);
      assert.deepStrictEqual(s.pending[0]?.command.args, { title: openTodo.title });
      assert.strictEqual(s.model.submission._tag, 'Saving');
      s.resolve(CreateTodo, openTodo);
      assert.strictEqual(s.model.submission._tag, 'Idle');
      assert.strictEqual(s.model.form.values.title, '');
    }),
  );

  it.effect('keeps the title and quotes the reference when the server fails', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoFormLogic, {});
      s.send(TodoFormMessage.UpdatedTitle({ title: openTodo.title }))
        .send(TodoFormMessage.RequestedCreateTodo())
        .fail(CreateTodo, new InternalServerError({ errorId }));
      assert.strictEqual(s.model.form.values.title, openTodo.title);
      assert.deepStrictEqual(s.model.submission, {
        _tag: 'Failed',
        error: new InternalServerError({ errorId }),
      });
    }),
  );

  it('never runs two creates at once or shows Adding… without one', () => {
    const { states } = Story.explore(
      TodoFormLogic,
      {},
      {
        messages: [
          TodoFormMessage.UpdatedTitle({ title: openTodo.title }),
          TodoFormMessage.UpdatedTitle({ title: ' ' }),
          TodoFormMessage.RequestedCreateTodo(),
        ],
        commands: [
          [CreateTodo, { success: [openTodo], error: [new InternalServerError({ errorId })] }],
        ],
        invariant: ({ model, pending }) =>
          pending.length <= 1 && (model.submission._tag === 'Saving') === (pending.length === 1),
        depth: 8,
      },
    );
    assert.isAbove(states, 10);
  });
});
