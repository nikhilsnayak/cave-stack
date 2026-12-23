import { defineRule } from 'vite-plus/lint/plugins';

import { isCallOf } from '#lib/ast.ts';

export const noInstanceof = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      useGuard: "Tell values apart with the union's `guards` or `Schema.is`, not `instanceof`.",
    },
  },
  create: (context) => ({
    BinaryExpression: (node) => {
      if (node.operator === 'instanceof') {
        context.report({ node, messageId: 'useGuard' });
      }
    },
    CallExpression: (node) => {
      if (isCallOf(node, { object: 'assert', property: 'instanceOf' })) {
        context.report({ node, messageId: 'useGuard' });
      }
    },
  }),
});
