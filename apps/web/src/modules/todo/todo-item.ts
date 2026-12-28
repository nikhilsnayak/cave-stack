import {
  TodoItemLogic,
  TodoItemMessage,
} from '@cave-stack/client-runtime/modules/todo/todo-item-logic';
import { AppRoute } from '@cave-stack/web/routes';
import * as stylex from '@stylexjs/stylex';
import { Html } from 'effect/ui/html';
import { Button, Checkbox } from 'effect/ui/kit';

import { button, checkbox } from '#lib/theme/controls.ts';
import { colors, space, text } from '#lib/theme/tokens.stylex.ts';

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
    color: colors.ink,
    textDecorationLine: { default: 'none', ':hover': 'underline' },
    overflowWrap: 'anywhere',
  },
  done: {
    color: colors.muted,
    textDecorationLine: 'line-through',
  },
});

export const TodoItem = Html.component(TodoItemLogic).make({
  view: (h) => {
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
      h.a
        .attr('href', AppRoute.TodoDetail.href({ params: { todoId: todo.id } }))
        .attrs(stylex.attrs(styles.title, done && styles.done))
        .children(todo.title),
      Button(h, { onPress: TodoItemMessage.ClickedDelete() })
        .attr('aria-label', `Delete ${todo.title}`)
        .attrs(stylex.attrs(button.base, button.quiet))
        .children('Delete'),
    );
  },
});
