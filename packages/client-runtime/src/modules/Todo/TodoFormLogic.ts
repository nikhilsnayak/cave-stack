import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import {
  Todo,
  TodoCreateInput,
  TodoTitle,
  todoTitleMaxLength,
} from '@cave-stack/contracts/modules/Todo/Schemas';
import { Effect, Option, Schema, String } from 'effect';
import { Command, Component, UiSchema, Validation } from 'effect/ui';

import { RequestError } from '#lib/rpc/RequestError.ts';
import { withRequestTimeout } from '#lib/rpc/RequestPolicy.ts';

import { Todos } from './Queries.ts';

export class CreateTodo extends Command.Service<CreateTodo>()('Todo/CreateTodo', {
  args: TodoCreateInput.fields,
  success: Todo,
  error: RequestError,
  invalidates: () => [Todos],
}) {
  static readonly layer = this.toLayer(
    Effect.gen(function* () {
      const client = yield* AppRpcClient;

      return (input) => client['Todo.Create'](input).pipe(withRequestTimeout);
    }),
  );
}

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

export const TodoFormMessage = UiSchema.TaggedEnum({
  UpdatedTitle: { title: Schema.String },
  SubmittedForm: {},
  SucceededCreateTodo: {},
  FailedCreateTodo: { error: RequestError },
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
  Failed: { form: TodoFormValidation.State, error: RequestError },
});
export type TodoFormModel = typeof TodoFormModel.Type;

const emptyForm = () => TodoFormModel.Idle({ form: TodoFormValidation.init({ title: '' }) });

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
