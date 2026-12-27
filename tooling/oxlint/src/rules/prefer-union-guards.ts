import { defineRule } from 'vite-plus/lint/plugins';

import { memberName, type Node } from '#lib/ast.ts';

function isTagRead(node: Node) {
  return memberName(node) === '_tag';
}

function isStringLiteral(node: Node) {
  return node.type === 'Literal' && typeof node.value === 'string';
}

const tagComparisonOperators = new Set(['===', '!==', '==', '!=']);

export const preferUnionGuards = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      useGuard:
        "Test the variant with the union's `guards`, or with `Predicate.isTagged` when the union has none, not by comparing `_tag`.",
    },
  },
  create: (context) => ({
    BinaryExpression: (node) => {
      const { left, right, operator } = node;
      const comparesTag =
        tagComparisonOperators.has(operator) &&
        ((isTagRead(left) && isStringLiteral(right)) ||
          (isStringLiteral(left) && isTagRead(right)));
      if (!comparesTag) {
        return;
      }

      context.report({ node, messageId: 'useGuard' });
    },
  }),
});
