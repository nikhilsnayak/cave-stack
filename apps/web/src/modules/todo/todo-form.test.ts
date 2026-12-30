import { openTodo, serverError } from '@cave-stack/client-runtime/modules/todo/fixtures';
import {
  CreateTodo,
  TodoFormEvents,
} from '@cave-stack/client-runtime/modules/todo/todo-form-logic';
import { OpenTodosLimitReached } from '@cave-stack/contracts/modules/todo/errors';
import { describe, it } from '@effect/vitest';
import { Effect } from 'effect';
import { HtmlLocator, HtmlScene } from 'effect/ui/html/testing';
import { Form, FormEvents } from 'effect/ui/kit';
import { Locator } from 'effect/ui/testing';

import { TodoForm } from './todo-form.ts';

const title = HtmlLocator.role('textbox', { name: 'Todo' });
const submit = FormEvents.Submitted({ fields: {}, entries: [] });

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
        .emitted(TodoFormEvents.StartedSave())
        .expectExact(CreateTodo)
        .expect(HtmlLocator.role('button', { name: 'Adding…' }))
        .toHaveAttribute('aria-disabled', 'true')
        .resolve(CreateTodo, openTodo)
        .emitted(TodoFormEvents.SucceededSave())
        .expect(title)
        .toHaveValue('');
    }),
  );

  it.effect('says what to do when there are too many open todos', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoForm, {});
      scene
        .type(title, openTodo.title)
        .childEmit(Form, submit)
        .emitted(TodoFormEvents.StartedSave())
        .fail(CreateTodo, OpenTodosLimitReached.make({}))
        .emitted(TodoFormEvents.FailedSave())
        .expect(HtmlLocator.role('alert'))
        .toHaveText('You already have 100 open todos. Finish or delete one first.');
    }),
  );

  it.effect('keeps the title and explains a failed add', () =>
    Effect.gen(function* () {
      const scene = yield* HtmlScene.make(TodoForm, {});
      scene
        .type(title, openTodo.title)
        .childEmit(Form, submit)
        .emitted(TodoFormEvents.StartedSave())
        .fail(CreateTodo, serverError)
        .emitted(TodoFormEvents.FailedSave())
        .expect(HtmlLocator.role('alert'))
        .toHaveText(`Something went wrong on our side. Reference ${serverError.errorId}.`)
        .expect(title)
        .toHaveValue(openTodo.title);
    }),
  );
});
