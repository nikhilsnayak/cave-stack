import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { memberName, objectName, type Node } from '#lib/ast.ts';

const keyedCalls = new Map([
  ['Command.make', 'Command'],
  ['Command.Service', 'Command'],
  ['UiRpc.CommandService', 'Command'],
  ['Query.make', 'Query'],
  ['Query.Service', 'Query'],
  ['UiRpc.QueryService', 'Query'],
]);

const domainKey = /^[A-Z][\dA-Za-z]*\/(?<name>[A-Z][\dA-Za-z]*)$/u;

function keyOf(
  call: ESTree.CallExpression,
  callee: Node,
): { kind: string; key: ESTree.StringLiteral } | undefined {
  const kind = keyedCalls.get(`${objectName(callee)}.${memberName(callee)}`);
  const [key] = call.arguments;
  return kind !== undefined && key?.type === 'Literal' && typeof key.value === 'string'
    ? { kind, key }
    : undefined;
}

export const nameKeysAfterTheClass = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { keyByName: 'Key this {{kind}} `<Domain>/{{name}}`, after its name.' },
  },
  create: (context) => {
    const check = (id: Node | null, keyed: ReturnType<typeof keyOf>) => {
      if (
        id?.type !== 'Identifier' ||
        keyed === undefined ||
        domainKey.exec(keyed.key.value)?.groups?.name === id.name
      ) {
        return;
      }

      context.report({
        node: keyed.key,
        messageId: 'keyByName',
        data: { kind: keyed.kind, name: id.name },
      });
    };
    return {
      VariableDeclarator: ({ id, init }) => {
        if (init?.type === 'CallExpression') {
          check(id, keyOf(init, init.callee));
        }
      },
      ClassDeclaration: ({ id, superClass }) => {
        if (superClass?.type === 'CallExpression' && superClass.callee.type === 'CallExpression') {
          check(id, keyOf(superClass, superClass.callee.callee));
        }
      },
    };
  },
});
