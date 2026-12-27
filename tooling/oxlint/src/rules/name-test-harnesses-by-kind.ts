import { defineRule } from 'vite-plus/lint/plugins';

import { memberName, objectName } from '#lib/ast.ts';

const harnessKinds = new Map([
  ['Story', 'story'],
  ['Scene', 'scene'],
  ['HtmlScene', 'scene'],
  ['Play', 'play'],
  ['HtmlPlay', 'play'],
]);

function capitalize(word: string) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export const nameTestHarnessesByKind = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      nameByKind: 'Name this {{kind}} `{{kind}}`, or `…{{suffix}}` when a test holds two.',
    },
  },
  create: (context) => ({
    VariableDeclarator: (node) => {
      const { init } = node;
      if (node.id.type !== 'Identifier' || init?.type !== 'YieldExpression' || !init.delegate) {
        return;
      }
      const call = init.argument;
      if (call?.type !== 'CallExpression' || memberName(call.callee) !== 'make') {
        return;
      }
      const kind = harnessKinds.get(objectName(call.callee) ?? '');
      if (kind === undefined) {
        return;
      }
      const suffix = capitalize(kind);
      if (node.id.name === kind || node.id.name.endsWith(suffix)) {
        return;
      }

      context.report({ node: node.id, messageId: 'nameByKind', data: { kind, suffix } });
    },
  }),
});
