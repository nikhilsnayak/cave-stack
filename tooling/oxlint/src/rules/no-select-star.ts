import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { sqlParts } from '#lib/ast.ts';

const starColumn = /(?:\b(?:select|returning)\s+(?:distinct\s+)?|,\s*)(?:[\w"?]+\.)?\*/iu;

export const noSelectStar = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { nameColumns: 'Name the columns instead of using `*`.' },
  },
  create: (context) => {
    const check = (node: ESTree.TaggedTemplateExpression | ESTree.CallExpression) => {
      if (
        starColumn.test(
          sqlParts(node)
            .map(({ text }) => text)
            .join('?'),
        )
      ) {
        context.report({ node, messageId: 'nameColumns' });
      }
    };

    return { TaggedTemplateExpression: check, CallExpression: check };
  },
});
