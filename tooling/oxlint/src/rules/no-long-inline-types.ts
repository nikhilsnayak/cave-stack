import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { objectName, memberName } from '#lib/ast.ts';

const maxInlineMembers = 2;

function isNamedByItsParent(node: ESTree.TSTypeLiteral) {
  const { parent } = node;
  if (parent.type === 'TSTypeAliasDeclaration') {
    return true;
  }
  const { parent: call } = parent;

  return (
    parent.type === 'TSTypeParameterInstantiation' &&
    call?.type === 'CallExpression' &&
    objectName(call.callee) === 'Context' &&
    memberName(call.callee) === 'Service'
  );
}

export const noLongInlineTypes = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      name: 'Declare an `interface` for an object type with more than two properties.',
    },
  },
  create: (context) => ({
    TSTypeLiteral: (node) => {
      if (node.members.length > maxInlineMembers && !isNamedByItsParent(node)) {
        context.report({ node, messageId: 'name' });
      }
    },
  }),
});
