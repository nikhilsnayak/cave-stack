import { defineRule } from 'vite-plus/lint/plugins';

import { memberName, type Node, possibleValues, propertyKey, textParts } from '#lib/ast.ts';

const pagePath = /^\/(?!\/)(?![^?#]*\.\w+(?:[?#]|$))/u;

function isPagePath(node: Node) {
  const address = textParts(node)
    .map(({ text }) => text)
    .join('0');
  return pagePath.test(address);
}

export const noTypedPath = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { useRoute: 'Take the address from its route, such as `AppRoute.Todo.href()`.' },
  },
  create: (context) => {
    const reportPaths = (address: Node | undefined) => {
      for (const node of possibleValues(address).filter((value) => isPagePath(value))) {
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
