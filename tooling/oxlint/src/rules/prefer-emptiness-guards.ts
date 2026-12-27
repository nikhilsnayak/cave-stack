import { defineRule } from 'vite-plus/lint/plugins';

import { memberName, type Node } from '#lib/ast.ts';

function isLength(node: Node) {
  return memberName(node) === 'length';
}

function isZero(node: Node) {
  return node.type === 'Literal' && node.value === 0;
}

function isOne(node: Node) {
  return node.type === 'Literal' && node.value === 1;
}

const emptinessOperators = new Set(['===', '!==', '==', '!=', '>', '<=']);

const mirroredEmptinessOperators = new Set(['===', '!==', '==', '!=', '<', '>=']);

const oneOperators = new Set(['>=', '<']);

const mirroredOneOperators = new Set(['<=', '>']);

export const preferEmptinessGuards = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      useEmptinessGuard:
        'Test emptiness with `Array.isReadonlyArrayEmpty`, `Array.isReadonlyArrayNonEmpty` or `String.isEmpty`, not `.length`.',
    },
  },
  create: (context) => ({
    UnaryExpression: (node) => {
      if (node.operator === '!' && isLength(node.argument)) {
        context.report({ node, messageId: 'useEmptinessGuard' });
      }
    },
    BinaryExpression: (node) => {
      const { left, right, operator } = node;
      const comparesLengthToZero =
        (emptinessOperators.has(operator) && isLength(left) && isZero(right)) ||
        (mirroredEmptinessOperators.has(operator) && isZero(left) && isLength(right));
      const comparesLengthToOne =
        (oneOperators.has(operator) && isLength(left) && isOne(right)) ||
        (mirroredOneOperators.has(operator) && isOne(left) && isLength(right));
      if (!comparesLengthToZero && !comparesLengthToOne) {
        return;
      }

      context.report({ node, messageId: 'useEmptinessGuard' });
    },
  }),
});
