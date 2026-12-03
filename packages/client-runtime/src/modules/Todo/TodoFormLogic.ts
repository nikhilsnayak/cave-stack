import { Todo, TodoCreateInput, TodoTitle } from '@cave-stack/contracts/modules/Todo/Schemas';
import { Effect, Option, Schema } from 'effect';
import { Command, Component, UiSchema, Validation } from 'effect/ui';

import { RequestError } from '#lib/rpc/RequestError.ts';
import { catchResponseDefects } from '#lib/rpc/RequestPolicy.ts';

import { AppRpcClient } from '../../AppRpcClient.ts';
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
      return (input) => client['Todo.Create'](input).pipe(catchResponseDefects);
    }),
  );
}

export const TodoFormLayer = CreateTodo.layer;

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
  UpdatedTitle: { title: Schema.String },
  RequestedCreateTodo: {},
  SucceededCreateTodo: {},
  FailedCreateTodo: { error: RequestError },
});
export type TodoFormMessage = typeof TodoFormMessage.Type;

const Submission = UiSchema.TaggedEnum({
  Idle: {},
  Saving: {},
  Failed: { error: RequestError },
});

const TodoFormModel = Schema.Struct({
  form: TodoFormValidation.State,
  submission: Submission,
});
type TodoFormModel = typeof TodoFormModel.Type;

const emptyForm = (): TodoFormModel => ({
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
    UpdatedTitle: ($, { title }) =>
      $.model.submission._tag === 'Saving'
        ? $.model
        : $.evolve({
            form: (form) => TodoFormValidation.change(form, 'title', title),
            submission: Submission.Idle(),
          }),
    RequestedCreateTodo: ($) => {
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
