const noInlineYield = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      bindYield: 'Bind the yielded value before using it in another expression.',
    },
  },
  create(context) {
    return {
      YieldExpression(node) {
        if (!node.delegate) {
          return;
        }

        const parent = node.parent;
        const isVariableInitializer = parent.type === 'VariableDeclarator' && parent.init === node;
        const isStandalone = parent.type === 'ExpressionStatement';
        const isReturned = parent.type === 'ReturnStatement';

        const isStandaloneAssignment =
          parent.type === 'AssignmentExpression' &&
          parent.right === node &&
          parent.parent.type === 'ExpressionStatement';

        if (isVariableInitializer || isStandalone || isReturned || isStandaloneAssignment) {
          return;
        }

        context.report({ node, messageId: 'bindYield' });
      },
    };
  },
};

const functionTypes = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
]);

const noNestedFunctionDeclaration = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      useArrow: 'Define functions inside another function as arrow functions.',
    },
  },
  create(context) {
    return {
      FunctionDeclaration(node) {
        if (node.generator || node.id === null) {
          return;
        }

        let parent = node.parent;
        while (parent && !functionTypes.has(parent.type)) {
          parent = parent.parent;
        }

        if (!parent) {
          return;
        }

        context.report({ node: node.id, messageId: 'useArrow' });
      },
    };
  },
};

export default {
  meta: { name: 'cave-stack' },
  rules: {
    'no-inline-yield': noInlineYield,
    'no-nested-function-declaration': noNestedFunctionDeclaration,
  },
};
