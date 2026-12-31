import { defineRule } from 'vite-plus/lint/plugins';

import { memberName, type Node, propertyKey, textParts } from '#lib/ast.ts';

const pagePath = /^\/(?!\/)(?![^?#]*\.\w+(?:[?#]|$))/u;

function typedPaths(node: Node | undefined): ReadonlyArray<Node> {
  if (node?.type === 'ConditionalExpression') {
    return [...typedPaths(node.consequent), ...typedPaths(node.alternate)];
  }
  if (node?.type === 'LogicalExpression') {
    return [...typedPaths(node.left), ...typedPaths(node.right)];
  }
  const address = textParts(node)
    .map(({ text }) => text)
    .join('0');
  return node !== undefined && pagePath.test(address) ? [node] : [];
}

export const noTypedPath = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { useRoute: 'Take the address from its route, such as `AppRoute.Todo.href()`.' },
  },
  create: (context) => {
    const reportPaths = (address: Node | undefined) => {
      for (const node of typedPaths(address)) {
        context.report({ node, messageId: 'useRoute' });
      }
    };
    return {
      Property: (node) => {
        if (propertyKey(node) === 'href') {
          reportPaths(node.value);
        }
      },
      CallExpression: ({ callee, arguments: [first, second] }) => {
        if (memberName(callee) === 'attr' && first?.type === 'Literal' && first.value === 'href') {
          reportPaths(second);
        }
        if (memberName(callee) === 'navigate') {
          reportPaths(first);
        }
      },
    };
  },
});
