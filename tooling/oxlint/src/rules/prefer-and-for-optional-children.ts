import { defineRule } from 'vite-plus/lint/plugins';

import { enclosingFunction, memberName, propertyKey, type Node } from '#lib/ast.ts';

function isNothing(node: Node) {
  return (
    (node.type === 'Literal' && (node.value === null || node.value === false)) ||
    (node.type === 'Identifier' && node.name === 'undefined')
  );
}

function isChildrenArgument(node: Node): boolean {
  const { parent } = node;
  if (parent?.type === 'ArrayExpression') {
    return isChildrenArgument(parent);
  }
  return (
    parent?.type === 'CallExpression' &&
    parent.arguments.some((argument) => argument === node) &&
    memberName(parent.callee) === 'children'
  );
}

const viewMethods = new Set(['view', 'fragment']);

function isViewFunction(fn: Node) {
  const { parent } = fn;
  if (parent?.type === 'Property' && parent.value === fn) {
    return propertyKey(parent) === 'view';
  }
  return parent?.type === 'CallExpression' && viewMethods.has(memberName(parent.callee) ?? '');
}

function isViewResult(node: Node) {
  const { parent } = node;
  if (parent?.type === 'ArrowFunctionExpression' && parent.body === node) {
    return isViewFunction(parent);
  }
  if (parent?.type !== 'ReturnStatement') {
    return false;
  }
  const fn = enclosingFunction(parent);
  return fn !== undefined && isViewFunction(fn);
}

export const preferAndForOptionalChildren = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      useAnd: 'Write `condition && child` instead of a ternary with an empty branch.',
      useNotAnd: 'Write `!condition && child` instead of a ternary with an empty branch.',
    },
  },
  create: (context) => ({
    ConditionalExpression: (node) => {
      const emptyConsequent = isNothing(node.consequent);
      if (emptyConsequent === isNothing(node.alternate)) {
        return;
      }
      if (!isChildrenArgument(node) && !isViewResult(node)) {
        return;
      }

      context.report({ node, messageId: emptyConsequent ? 'useNotAnd' : 'useAnd' });
    },
  }),
});
