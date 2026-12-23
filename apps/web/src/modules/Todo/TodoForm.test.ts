import { openTodo } from '@cave-stack/client-runtime/modules/Todo/Fixtures';
import { CreateTodo } from '@cave-stack/client-runtime/modules/Todo/TodoFormLogic';
import { InternalServerError } from '@cave-stack/contracts/lib/Errors';
import { describe, it } from '@effect/vitest';
import { Effect } from 'effect';
import { HtmlLocator, HtmlScene } from 'effect/ui/html/testing';
import { Form, FormEvents } from 'effect/ui/kit';
import { Locator } from 'effect/ui/testing';

import { TodoForm } from './TodoForm.ts';

const title = HtmlLocator.role('textbox', { name: 'Todo' });
const submit = FormEvents.Submitted({ fields: {}, entries: [] });
const errorId = '0193a1b2-0000-7000-8000-0000000000ff';

describe('TodoForm', () => {
  it.effect('asks for a title before adding', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoForm, {});
      scene
        .type(title, '   ')
        .childEmit(Form, submit)
        .expectNone()
        .expect(title)
        .toHaveAttribute('aria-invalid', 'true')
        .expect(Locator.text('Enter a title'))
        .toExist();
    }),
  );

  it.effect('shows the todo being added, then starts over', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoForm, {});
      scene
        .type(title, openTodo.title)
        .childEmit(Form, submit)
        .expectExact(CreateTodo)
        .expect(HtmlLocator.role('button', { name: 'Adding…' }))
        .toHaveAttribute('aria-disabled', 'true')
        .resolve(CreateTodo, openTodo)
        .expect(title)
        .toHaveValue('');
    }),
  );

  it.effect('keeps the title and explains a failed add', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoForm, {});
      scene
        .type(title, openTodo.title)
        .childEmit(Form, submit)
        .fail(CreateTodo, InternalServerError.make({ errorId }))
        .expect(HtmlLocator.role('alert'))
        .toHaveText(`Something went wrong on our side. Reference ${errorId}.`)
        .expect(title)
        .toHaveValue(openTodo.title);
    }),
  );
});
