import { defineRule } from 'vite-plus/lint/plugins';

import { isFunction, propertyKey, requireBlankLineBetween } from '#lib/ast.ts';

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

      for (const [index, property] of node.properties.entries()) {
        const previous = node.properties[index - 1];
        if (previous !== undefined) {
          requireBlankLineBetween({ context, previous, node: property });
        }
      }
    },
  }),
});
