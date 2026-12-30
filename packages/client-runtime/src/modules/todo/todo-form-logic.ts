import { appRpcTarget } from '@cave-stack/client-runtime/app-rpc-client';
import { OpenTodosLimitReached } from '@cave-stack/contracts/modules/todo/errors';
import { TodoTitle, todoTitleMaxLength } from '@cave-stack/contracts/modules/todo/schemas';
import { Option, Schema, String } from 'effect';
import { Command, Component, UiRpc, UiSchema, Validation } from 'effect/ui';

import { RequestError } from '#lib/rpc/request-error.ts';

import { Todos } from './queries.ts';

export class CreateTodo extends UiRpc.CommandService<CreateTodo>()('Todo/CreateTodo', {
  ...appRpcTarget,
  tag: 'Todo.Create',
  invalidates: () => [Todos],
}) {}

export const TodoFormLayer = CreateTodo.layer;

const TitleInput = Schema.Trim.pipe(Schema.decodeTo(TodoTitle));
const parseTitle = Schema.decodeOption(TitleInput);

export const TodoFormValidation = Validation.make({
  title: {
    required: 'Enter a title',
    isEmpty: (value) => String.isEmpty(String.trim(value)),
    rules: [
      Validation.Rule.fromSchema(
        TitleInput,
        `Keep the title to ${todoTitleMaxLength} characters or fewer`,
      ),
    ],
  },
});

const CreateTodoError = Schema.Union([RequestError, OpenTodosLimitReached]);

export const TodoFormMessage = UiSchema.TaggedEnum({
  UpdatedTitle: { title: Schema.String },
  SubmittedForm: {},
  SucceededCreateTodo: {},
  FailedCreateTodo: { error: CreateTodoError },
});
export type TodoFormMessage = typeof TodoFormMessage.Type;

export const TodoFormEvents = UiSchema.TaggedEnum({
  StartedSave: {},
  SucceededSave: {},
  FailedSave: {},
});
export type TodoFormEvents = typeof TodoFormEvents.Type;

export const TodoFormModel = UiSchema.TaggedEnum({
  Idle: { form: TodoFormValidation.State },
  Submitting: { form: TodoFormValidation.State },
  Failed: { form: TodoFormValidation.State, error: CreateTodoError },
});
export type TodoFormModel = typeof TodoFormModel.Type;

function emptyForm() {
  return TodoFormModel.Idle({ form: TodoFormValidation.init({ title: '' }) });
}

function createTodo(title: string) {
  return CreateTodo.make({ title }).pipe(
    Command.match({
      onSuccess: () => TodoFormMessage.SucceededCreateTodo(),
      onFailure: (error) => TodoFormMessage.FailedCreateTodo({ error }),
    }),
  );
}

export const TodoFormLogic = Component.define({
  name: 'TodoForm',
  model: TodoFormModel,
  message: TodoFormMessage,
  events: TodoFormEvents,
  restore: (model) =>
    TodoFormModel.guards.Submitting(model) ? TodoFormModel.Idle({ form: model.form }) : model,
}).logic({
  init: emptyForm,
  update: {
    UpdatedTitle: ($, { title }) =>
      TodoFormModel.guards.Submitting($.model)
        ? $.model
        : TodoFormModel.Idle({ form: TodoFormValidation.change($.model.form, 'title', title) }),

    SubmittedForm: ($) => {
      if (TodoFormModel.guards.Submitting($.model)) {
        return $.model;
      }
      const form = TodoFormValidation.submit($.model.form);
      const maybeTitle = TodoFormValidation.validate(form).value.pipe(
        Option.flatMap((values) => parseTitle(values.title)),
      );

      return maybeTitle.pipe(
        Option.match({
          onNone: () => TodoFormModel.Idle({ form }),
          onSome: (title) =>
            $.set(TodoFormModel.Submitting({ form }))
              .emit(TodoFormEvents.StartedSave())
              .run(createTodo(title)),
        }),
      );
    },

    SucceededCreateTodo: ($) => $.set(emptyForm()).emit(TodoFormEvents.SucceededSave()),

    FailedCreateTodo: ($, { error }) =>
      $.set(TodoFormModel.Failed({ form: $.model.form, error })).emit(TodoFormEvents.FailedSave()),
  },
});
