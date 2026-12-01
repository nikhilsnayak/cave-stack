import { InternalServerError } from '@cave-stack/contracts/InternalServerError';
import { Story } from '@effect/ui/testing';
import { assert, describe, it } from '@effect/vitest';
import { Effect } from 'effect';

import { CreateTodo, TodoFormLogic, TodoFormMessage } from '#modules/Todo/index.ts';

import { openTodo } from './support/todos.ts';

const errorId = '0193a1b2-0000-7000-8000-0000000000ff';

describe('TodoFormLogic', () => {
  it.effect('refuses a blank title', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoFormLogic, {});
      s.send(TodoFormMessage.UpdatedTitle({ value: '   ' }))
        .send(TodoFormMessage.SubmittedForm())
        .expectNone();
      assert.strictEqual(s.model.submission._tag, 'Idle');
    }),
  );

  it.effect('creates a todo with the trimmed title and starts over', () =>
    Effect.gen(function* () {
      const s = yield* Story.make(TodoFormLogic, {});
      s.send(TodoFormMessage.UpdatedTitle({ value: `  ${openTodo.title} ` }))
        .send(TodoFormMessage.SubmittedForm())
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
      s.send(TodoFormMessage.UpdatedTitle({ value: openTodo.title }))
        .send(TodoFormMessage.SubmittedForm())
        .fail(CreateTodo, new InternalServerError({ errorId }));
      assert.strictEqual(s.model.form.values.title, openTodo.title);
      assert.deepStrictEqual(s.model.submission, {
        _tag: 'Failed',
        error: new InternalServerError({ errorId }),
      });
    }),
  );
});
