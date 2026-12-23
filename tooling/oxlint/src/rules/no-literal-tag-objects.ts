import { defineRule } from 'vite-plus/lint/plugins';

import { propertyKey } from '#lib/ast.ts';

export const noLiteralTagObjects = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      useConstructor:
        'Build a variant with its constructor, such as `Model.Idle({ ... })`, and match one with `Match.tag`, not a literal `_tag` object.',
    },
  },
  create: (context) => ({
    Property: (node) => {
      if (node.parent.type !== 'ObjectExpression' || propertyKey(node) !== '_tag') {
        return;
      }

      context.report({ node, messageId: 'useConstructor' });
    },
  }),
});
