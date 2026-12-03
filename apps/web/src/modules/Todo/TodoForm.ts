import { requestErrorMessage } from '@cave-stack/client-runtime/lib/rpc/RequestError';
import {
  TodoFormLayer,
  TodoFormLogic,
  TodoFormMessage,
  TodoFormValidation,
} from '@cave-stack/client-runtime/modules/Todo/TodoFormLogic';
import * as stylex from '@stylexjs/stylex';
import { Component } from 'effect/ui';
import { Html } from 'effect/ui/html';
import { Button, Field, fieldValidationProps, Form, Input } from 'effect/ui/kit';

import { button, field } from '#theme/controls.ts';
import { space } from '#theme/tokens.stylex.ts';

export const TodoForm = Html.component(TodoFormLogic)
  .make({
    view: (h, model) => {
      const { title } = TodoFormValidation.validate(model.form).fields;
      const saving = model.submission._tag === 'Saving';
      return Form(h, {
        onEmit: () => TodoFormMessage.RequestedCreateTodo(),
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
                          .attr('readonly', saving ? '' : undefined)
                          .attrs(
                            stylex.attrs(field.control, title._tag === 'Invalid' && field.invalid),
                          ),
                        props: { value: title.value },
                        onUpdate: ({ value }) => TodoFormMessage.UpdatedTitle({ title: value }),
                      }),
                      titleField
                        .error(h.p)
                        ?.attrs(stylex.attrs(field.error))
                        .children(title._tag === 'Invalid' ? (title.errors[0] ?? '') : ''),
                    ),
              }),
              Button(h, {
                props: { type: 'submit', disabled: saving, focusableWhenDisabled: true },
              })
                .attrs(
                  stylex.attrs(
                    button.base,
                    button.primary,
                    styles.submit,
                    saving && button.disabled,
                  ),
                )
                .children(saving ? 'Adding…' : 'Add'),
              model.submission._tag === 'Failed' &&
                h.p
                  .attr('role', 'alert')
                  .attrs(stylex.attrs(field.error, styles.failure))
                  .children(requestErrorMessage(model.submission.error)),
            ),
      });
    },
  })
  .pipe(Component.provide(TodoFormLayer));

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
    marginTop: '1.4rem',
  },
  failure: {
    gridColumn: '1 / -1',
  },
});
