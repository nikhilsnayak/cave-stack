import { requestErrorMessage } from '@cave-stack/client-runtime/lib/rpc/RequestError';
import {
  TodoItemLayer,
  TodoItemLogic,
  TodoItemMessage,
  TodoItemModel,
} from '@cave-stack/client-runtime/modules/Todo/TodoItemLogic';
import * as stylex from '@stylexjs/stylex';
import { Component } from 'effect/ui';
import { Html } from 'effect/ui/html';
import { Button, Checkbox } from 'effect/ui/kit';

import { button, checkbox } from '#lib/theme/Controls.ts';
import { colors, space, text } from '#lib/theme/Tokens.stylex.ts';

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

export const TodoItem = Html.component(TodoItemLogic)
  .make({
    view: (h, model) => {
      const { todo } = h.props;
      const done = todo.status === 'Done';
      return h.li.attrs(stylex.attrs(styles.row)).children(
        Checkbox(h, {
          props: { checked: done },
          onEmit: {
            Toggled: ({ checked }) =>
              TodoItemMessage.ToggledDoneCheckbox({ status: checked ? 'Done' : 'Open' }),
          },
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
        Button(h, { onPress: TodoItemMessage.ClickedDelete() })
          .attr('aria-label', `Delete ${todo.title}`)
          .attrs(stylex.attrs(button.base, button.quiet))
          .children('Delete'),
        TodoItemModel.guards.Failed(model) &&
          h.p
            .attr('role', 'alert')
            .attrs(stylex.attrs(styles.failure))
            .children(requestErrorMessage(model.error)),
      );
    },
  })
  .pipe(Component.provide(TodoItemLayer));
