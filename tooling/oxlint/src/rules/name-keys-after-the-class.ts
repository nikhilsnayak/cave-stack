import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { memberName, objectName, type Node } from '#lib/ast.ts';

const keyedServices = new Set(['Command', 'Query']);

const domainKey = /^[A-Z][\dA-Za-z]*\/(?<name>[A-Z][\dA-Za-z]*)$/u;

const serviceKey = (
  superClass: Node | null,
): { kind: string; key: ESTree.StringLiteral } | undefined => {
  if (superClass?.type !== 'CallExpression' || superClass.callee.type !== 'CallExpression') {
    return undefined;
  }
  const kind = objectName(superClass.callee.callee) ?? '';
  const [key] = superClass.arguments;
  return keyedServices.has(kind) &&
    memberName(superClass.callee.callee) === 'Service' &&
    key?.type === 'Literal' &&
    typeof key.value === 'string'
    ? { kind, key: key }
    : undefined;
};

const madeKey = (init: Node | null): { kind: string; key: ESTree.StringLiteral } | undefined => {
  if (init?.type !== 'CallExpression') {
    return undefined;
  }
  const kind = objectName(init.callee) ?? '';
  const [key] = init.arguments;
  return keyedServices.has(kind) &&
    memberName(init.callee) === 'make' &&
    key?.type === 'Literal' &&
    typeof key.value === 'string'
    ? { kind, key }
    : undefined;
};

export const nameKeysAfterTheClass = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { keyByName: 'Key this {{kind}} `<Domain>/{{name}}`, after its name.' },
  },
  create: (context) => ({
    VariableDeclarator: (node) => {
      const made = madeKey(node.init);
      if (node.id.type !== 'Identifier' || made === undefined) {
        return;
      }
      const { name } = node.id;
      if (domainKey.exec(made.key.value)?.groups?.name === name) {
        return;
      }

      context.report({ node: made.key, messageId: 'keyByName', data: { kind: made.kind, name } });
    },
    ClassDeclaration: (node) => {
      const service = serviceKey(node.superClass);
      if (node.id === null || service === undefined) {
        return;
      }
      const { name } = node.id;
      if (domainKey.exec(service.key.value)?.groups?.name === name) {
        return;
      }

      context.report({
        node: service.key,
        messageId: 'keyByName',
        data: { kind: service.kind, name },
      });
    },
  }),
});
