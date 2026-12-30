import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { propertyKey, rawValues } from '#lib/ast.ts';

const spacing = /^(?:margin|padding)(?:$|[A-Z])|^(?:gap|rowGap|columnGap)$/u;
const length = /\d(?:%|[a-z])/iu;

function isRawLength(value: string | number) {
  return typeof value === 'number' ? value !== 0 : length.test(value);
}

export const noRawSpacing = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { useSpace: 'Take the spacing from `space`, not a raw value.' },
  },
  create: (context) => ({
    'CallExpression[callee.object.name="stylex"][callee.property.name=/^(?:create|keyframes)$/] Property Property':
      (node: ESTree.ObjectProperty) => {
        if (spacing.test(propertyKey(node) ?? '')) {
          for (const value of rawValues(node.value, isRawLength)) {
            context.report({ node: value, messageId: 'useSpace' });
          }
        }
      },
  }),
});
