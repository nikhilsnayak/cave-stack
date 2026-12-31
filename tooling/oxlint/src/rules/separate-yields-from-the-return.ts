import { defineRule } from 'vite-plus/lint/plugins';

import { requireBlankLineBetween, type Node } from '#lib/ast.ts';

function statementExpression(statement: Node) {
  if (statement.type === 'ExpressionStatement') {
    return statement.expression;
  }
  if (statement.type === 'VariableDeclaration') {
    return statement.declarations.at(-1)?.init;
  }
  return undefined;
}

function isYieldStatement(statement: Node) {
  const expression = statementExpression(statement);
  return expression?.type === 'YieldExpression' && expression.delegate;
}

export const separateYieldsFromTheReturn = defineRule({
  meta: {
    type: 'layout',
    fixable: 'whitespace',
    schema: [],
    messages: { separate: 'Put a blank line between the last `yield*` and the `return`.' },
  },
  create: (context) => ({
    ReturnStatement: (node) => {
      const block = node.parent;
      if (block.type !== 'BlockStatement') {
        return;
      }
      const previous = block.body[block.body.indexOf(node) - 1];
      if (previous !== undefined && isYieldStatement(previous)) {
        requireBlankLineBetween({ context, previous, node });
      }
    },
  }),
});
