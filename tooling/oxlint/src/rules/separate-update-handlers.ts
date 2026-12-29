import { defineRule } from 'vite-plus/lint/plugins';

import { hasBlankLineBetween, isFunction, propertyKey } from '#lib/ast.ts';

export const separateUpdateHandlers = defineRule({
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    schema: [],
    messages: { separate: 'Put a blank line between `update` handlers.' },
  },
  create: (context) => ({
    ObjectExpression: (node) => {
      const { parent } = node;
      const isUpdate =
        parent.type === 'Property' && parent.value === node && propertyKey(parent) === 'update';
      const isHandlers =
        node.properties.length > 1 &&
        node.properties.every(
          (property) => property.type === 'Property' && isFunction(property.value),
        );
      if (!isUpdate || !isHandlers) {
        return;
      }

      const { text } = context.sourceCode;
      for (const [index, property] of node.properties.entries()) {
        const previous = node.properties[index - 1];
        if (
          previous === undefined ||
          hasBlankLineBetween({ text, from: previous.range[1], to: property.range[0] })
        ) {
          continue;
        }
        const newline = text.indexOf('\n', previous.range[1]);
        const isOnNextLine = newline !== -1 && newline < property.range[0];
        context.report({
          node: property,
          messageId: 'separate',
          ...(isOnNextLine && {
            fix: (fixer) => fixer.insertTextAfterRange([newline, newline + 1], '\n'),
          }),
        });
      }
    },
  }),
});
