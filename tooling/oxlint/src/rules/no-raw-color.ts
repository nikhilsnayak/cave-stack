import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { propertyKey, rawValues } from '#lib/ast.ts';

const colorProperty =
  /color|shadow|filter$|^(?:background|border|outline|fill|stroke|textDecoration|columnRule)/iu;
const color =
  /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(|\b(?:black|white|gr[ae]y|red|orange|yellow|green|blue|purple|pink|brown)\b/iu;
const address = /url\([^)]*\)/giu;

function isRawColor(value: string | number) {
  return color.test(String(value).replaceAll(address, ''));
}

export const noRawColor = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { useToken: 'Take the color from the theme, not a raw value.' },
  },
  create: (context) => ({
    'CallExpression[callee.object.name="stylex"][callee.property.name=/^(?:create|keyframes)$/] Property Property':
      (node: ESTree.ObjectProperty) => {
        if (colorProperty.test(propertyKey(node) ?? '')) {
          for (const value of rawValues(node.value, isRawColor)) {
            context.report({ node: value, messageId: 'useToken' });
          }
        }
      },
  }),
});
