import { defineRule } from 'vite-plus/lint/plugins';

import { propertyKey, rawValues } from '#lib/ast.ts';

const spacing =
  /^(?:gap|rowGap|columnGap|(?:margin|padding)(?:Top|Right|Bottom|Left|(?:Block|Inline)(?:Start|End)?)?)$/u;
const innermostCall = /[\w-]*\([^()]*\)/gu;
const oneValue = /^\s*[^\s*/]+\s*$/u;
const picksOneLength = /^(?:min|max|clamp)$/u;
const length = /(?:^|\s)-?(?!0(?![\d.])|1px(?:\s|$))\d*\.?\d+(?:%|[a-z]+)(?=\s|$)/iu;
const fixedLength = /(?:^|\s)-?(?!0(?![\d.])|1px(?:\s|$))\d*\.?\d+(?:px|r?em)(?=\s|$)/iu;

function replaceCalls(text: string, replacement: (call: string) => string): string {
  const rest = text.replaceAll(innermostCall, replacement);
  return rest === text ? text : replaceCalls(rest, replacement);
}

function partsOf(call: string) {
  const [name = '', content = ''] = call.slice(0, -1).split('(');
  return { name, content };
}

function withoutSums(call: string) {
  const { name, content } = partsOf(call);
  return name === 'calc' && oneValue.test(content) ? content : '';
}

function lengthsToPickFrom(call: string) {
  const { name, content } = partsOf(call);
  return picksOneLength.test(name) ? content.replaceAll(',', ' ') : withoutSums(call);
}

function isRawLength(value: string | number) {
  return typeof value === 'number'
    ? value !== 0
    : length.test(replaceCalls(value, withoutSums)) ||
        fixedLength.test(replaceCalls(value, lengthsToPickFrom));
}

export const noRawSpacing = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      useSpace:
        'Take the spacing from `space`, not a raw value. To line up with an icon or a border, write the sum: `calc((1.5rem - 1rem) / 2)`.',
    },
  },
  create: (context) => ({
    Property: (node) => {
      if (spacing.test(propertyKey(node) ?? '')) {
        for (const value of rawValues(node.value, isRawLength)) {
          context.report({ node: value, messageId: 'useSpace' });
        }
      }
    },
  }),
});
