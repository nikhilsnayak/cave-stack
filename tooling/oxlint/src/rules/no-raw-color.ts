import { defineRule } from 'vite-plus/lint/plugins';

import { memberName, type Node, objectName, propertyKey, rawValues } from '#lib/ast.ts';

const colorProperty =
  /color|shadow|image$|filter$|^(?:background|border|outline|fill|stroke|mask|textDecoration|columnRule)/iu;
const colorCode = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/iu;
const colorWord = /\b(?:black|white|gr[ae]y|red|orange|yellow|green|blue|purple|pink|brown)\b/iu;
const address = /url\([^)]*\)/giu;
const styles = new Set(['create', 'keyframes']);
const tokens = new Set(['createTheme', 'defineConsts', 'defineVars']);

function isColorCode(value: string | number) {
  return colorCode.test(String(value).replaceAll(address, ''));
}

function isColor(value: string | number) {
  return isColorCode(value) || colorWord.test(String(value).replaceAll(address, ''));
}

function stylexCall(node: Node): string {
  for (let current = node.parent; current !== null; current = current.parent) {
    if (current.type === 'CallExpression' && objectName(current.callee) === 'stylex') {
      return memberName(current.callee) ?? '';
    }
  }
  return '';
}

function isAttribute({ parent }: Node) {
  const call = parent?.parent;
  return call?.type === 'CallExpression' && memberName(call.callee) === 'attrs';
}

function isColorProperty(node: Node) {
  return colorProperty.test(propertyKey(node) ?? '');
}

export const noRawColor = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { useToken: 'Take the color from the theme, not a raw value.' },
  },
  create: (context) => {
    const report = (values: ReadonlyArray<Node>) => {
      for (const node of values) {
        context.report({ node, messageId: 'useToken' });
      }
    };

    return {
      Property: (node) => {
        const call = stylexCall(node);
        if (isColorProperty(node) && !tokens.has(call)) {
          report(
            rawValues(node.value, styles.has(call) || isAttribute(node) ? isColor : isColorCode),
          );
        }
      },
      CallExpression: ({ callee, arguments: [name, value] }) => {
        if (
          memberName(callee) === 'attr' &&
          name?.type === 'Literal' &&
          colorProperty.test(String(name.value)) &&
          value !== undefined
        ) {
          report(rawValues(value, isColor));
        }
      },
    };
  },
});
