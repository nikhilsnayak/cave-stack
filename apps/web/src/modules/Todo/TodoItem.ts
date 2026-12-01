import { requestErrorMessage } from '@cave-stack/client-runtime/AppRpcClient';
import { TodoItemLogic, TodoItemMessage } from '@cave-stack/client-runtime/modules/Todo';
import { Button, Checkbox } from '@effect/ui-kit';
import { Html } from '@effect/ui/html';
import * as stylex from '@stylexjs/stylex';

import { button, checkbox } from '#internal/theme/controls.ts';
import { colors, space, text } from '#internal/theme/tokens.stylex.ts';

export const TodoItem = Html.component(TodoItemLogic).make({
  view: (h, model) => {
    const { todo } = h.props;
    const deleting = model._tag === 'Deleting';
    const done = todo.status === 'done';
    return h.li.attrs(stylex.attrs(styles.row)).children(
      Checkbox(h, {
        props: { checked: done, readOnly: deleting },
        onEmit: { Toggled: ({ checked }) => TodoItemMessage.ToggledDone({ checked }) },
        view: (doneCheckbox) =>
          doneCheckbox
            .root(h.button)
            .attr('aria-label', todo.title)
            .attrs(stylex.attrs(checkbox.box, done && checkbox.checked))
            .children(
              doneCheckbox.checked &&
                doneCheckbox.indicator(h.span).attrs(stylex.attrs(checkbox.tick)),
            ),
      }),
      h.span.attrs(stylex.attrs(styles.title, done && styles.done)).children(todo.title),
      Button(h, {
        props: { disabled: deleting, focusableWhenDisabled: true },
        onPress: TodoItemMessage.RequestedDelete(),
      })
        .attr('aria-label', `Delete ${todo.title}`)
        .attrs(stylex.attrs(button.base, button.quiet, deleting && button.disabled))
        .children(deleting ? 'Deleting…' : 'Delete'),
      model._tag === 'Failed' &&
        h.p
          .attr('role', 'alert')
          .attrs(stylex.attrs(styles.failure))
          .children(requestErrorMessage(model.error)),
    );
  },
});

const styles = stylex.create({
  row: {
    display: 'grid',
    gridTemplateColumns: 'auto 1fr auto',
    alignItems: 'center',
    columnGap: space.sm,
    paddingBlock: space.sm,
    borderBottomWidth: '1px',
    borderBottomStyle: 'solid',
    borderBottomColor: colors.rule,
  },
  title: {
    fontSize: text.body,
    overflowWrap: 'anywhere',
  },
  done: {
    color: colors.muted,
    textDecorationLine: 'line-through',
  },
  failure: {
    gridColumn: '2 / -1',
    fontSize: text.small,
    color: colors.danger,
  },
});
