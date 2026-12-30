import { requestErrorMessage } from '@cave-stack/client-runtime/lib/rpc/request-error';
import { openTodosLimitText } from '@cave-stack/client-runtime/modules/todo/open-todos-limit-text';
import {
  TodoFormLayer,
  TodoFormLogic,
  TodoFormMessage,
  TodoFormModel,
  TodoFormValidation,
} from '@cave-stack/client-runtime/modules/todo/todo-form-logic';
import * as stylex from '@stylexjs/stylex';
import { Predicate } from 'effect';
import { Component } from 'effect/ui';
import { Html } from 'effect/ui/html';
import { Button, Field, fieldValidationProps, Form, Input } from 'effect/ui/kit';

import { button, field } from '#lib/theme/controls.ts';
import { space } from '#lib/theme/tokens.stylex.ts';

const styles = stylex.create({
  form: {
    display: 'grid',
    gridTemplateColumns: '1fr auto',
    alignItems: 'start',
    columnGap: space.sm,
    rowGap: space.xs,
  },
  field: {
    display: 'grid',
    gap: space.xxs,
  },
  submit: {
    marginTop: space.lg,
  },
  failure: {
    gridColumn: '1 / -1',
  },
});

export const TodoForm = Html.component(TodoFormLogic)
  .make({
    view: (h, model) => {
      const { title } = TodoFormValidation.validate(model.form).fields;
      const submitting = TodoFormModel.guards.Submitting(model);
      return Form(h, {
        onEmit: () => TodoFormMessage.SubmittedForm(),
        view: (form) =>
          form
            .root(h.form)
            .attr('aria-label', 'Add a todo')
            .attrs(stylex.attrs(styles.form))
            .children(
              Field(h, {
                props: fieldValidationProps(title),
                view: (titleField) =>
                  titleField
                    .root(h.div)
                    .attrs(stylex.attrs(styles.field))
                    .children(
                      titleField.label(h.label).attrs(stylex.attrs(field.label)).children('Todo'),
                      Input(h, {
                        element: titleField
                          .control(h.input)
                          .attr('autocomplete', 'off')
                          .attr('placeholder', 'What needs doing?')
                          .attr('readonly', submitting ? '' : undefined)
                          .attrs(
                            stylex.attrs(
                              field.control,
                              Predicate.isTagged(title, 'Invalid') && field.invalid,
                            ),
                          ),
                        props: { value: title.value },
                        onUpdate: ({ value }) => TodoFormMessage.UpdatedTitle({ title: value }),
                      }),
                      titleField
                        .error(h.p)
                        ?.attrs(stylex.attrs(field.error))
                        .children(
                          Predicate.isTagged(title, 'Invalid') ? (title.errors[0] ?? '') : '',
                        ),
                    ),
              }),
              Button(h, {
                props: { type: 'submit', disabled: submitting, focusableWhenDisabled: true },
              })
                .attrs(
                  stylex.attrs(
                    button.base,
                    button.primary,
                    styles.submit,
                    submitting && button.disabled,
                  ),
                )
                .children(submitting ? 'Adding…' : 'Add'),
              TodoFormModel.guards.Failed(model) &&
                h.p
                  .attr('role', 'alert')
                  .attrs(stylex.attrs(field.error, styles.failure))
                  .children(
                    Predicate.isTagged(model.error, 'OpenTodosLimitReached')
                      ? openTodosLimitText
                      : requestErrorMessage(model.error),
                  ),
            ),
      });
    },
  })
  .pipe(Component.provide(TodoFormLayer));
