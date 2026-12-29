import { defineRule } from 'vite-plus/lint/plugins';

import { hasBlankLineBetween, type Node } from '#lib/ast.ts';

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
      if (previous === undefined || !isYieldStatement(previous)) {
        return;
      }
      const { text } = context.sourceCode;
      if (hasBlankLineBetween({ text, from: previous.range[1], to: node.range[0] })) {
        return;
      }
      const newline = text.indexOf('\n', previous.range[1]);
      context.report({
        node,
        messageId: 'separate',
        ...(newline !== -1 &&
          newline < node.range[0] && {
            fix: (fixer) => fixer.insertTextAfterRange([newline, newline + 1], '\n'),
          }),
      });
    },
  }),
});
