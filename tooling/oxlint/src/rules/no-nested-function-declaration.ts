import { defineRule } from 'vite-plus/lint/plugins';

import { enclosingFunction } from '#lib/ast.ts';

export const noNestedFunctionDeclaration = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      useArrow: 'Define functions inside another function as arrow functions.',
    },
  },
  create: (context) => ({
    FunctionDeclaration: (node) => {
      if (!node.generator && enclosingFunction(node) !== undefined) {
        context.report({ node, messageId: 'useArrow' });
      }
    },
  }),
});
