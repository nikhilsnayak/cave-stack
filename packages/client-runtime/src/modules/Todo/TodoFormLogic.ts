import { TodoTitle } from '@cave-stack/contracts/modules/Todo';
import { Command, Component, UiSchema, Validation } from '@effect/ui';
import { Option, Schema } from 'effect';

import { RequestError } from '#internal/AppRpcClient.ts';

import { CreateTodo } from './Todos.ts';

const TitleInput = Schema.Trim.pipe(Schema.decodeTo(TodoTitle));
const parseTitle = Schema.decodeOption(TitleInput);

export const TodoFormValidation = Validation.make({
  title: {
    required: 'Enter a title',
    isEmpty: (value) => value.trim() === '',
    rules: [Validation.Rule.fromSchema(TitleInput, 'Keep the title to 200 characters or fewer')],
  },
});

export const TodoFormMessage = UiSchema.TaggedEnum({
  UpdatedTitle: { value: Schema.String },
  SubmittedForm: {},
  SucceededCreateTodo: {},
  FailedCreateTodo: { error: RequestError },
});

const Submission = UiSchema.TaggedEnum({
  Idle: {},
  Saving: {},
  Failed: { error: RequestError },
});

const TodoFormModel = Schema.Struct({
  form: TodoFormValidation.State,
  submission: Submission,
});

const emptyForm = (): typeof TodoFormModel.Type => ({
  form: TodoFormValidation.init({ title: '' }),
  submission: Submission.Idle(),
});

const createTodo = (title: string) =>
  CreateTodo.make({ title }).pipe(
    Command.match({
      onSuccess: () => TodoFormMessage.SucceededCreateTodo(),
      onFailure: (error) => TodoFormMessage.FailedCreateTodo({ error }),
    }),
  );

export const TodoFormLogic = Component.define({
  name: 'TodoForm',
  model: TodoFormModel,
  message: TodoFormMessage,
  restore: (model) =>
    model.submission._tag === 'Saving' ? { ...model, submission: Submission.Idle() } : model,
}).logic({
  init: emptyForm,
  update: {
    UpdatedTitle: ($, { value }) =>
      $.model.submission._tag === 'Saving'
        ? $.model
        : $.evolve({
            form: (form) => TodoFormValidation.change(form, 'title', value),
            submission: Submission.Idle(),
          }),
    SubmittedForm: ($) => {
      const form = TodoFormValidation.submit($.model.form);
      const title = Option.flatMap(TodoFormValidation.validate(form).value, ({ title }) =>
        parseTitle(title),
      );
      return Option.match(title, {
        onNone: () => $.evolve({ form }),
        onSome: (title) =>
          $.model.submission._tag === 'Saving'
            ? $.model
            : $.evolve({ form, submission: Submission.Saving() }).run(createTodo(title)),
      });
    },
    SucceededCreateTodo: () => emptyForm(),
    FailedCreateTodo: ($, { error }) => $.evolve({ submission: Submission.Failed({ error }) }),
  },
});
