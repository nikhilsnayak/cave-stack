import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { sqlParts } from '#lib/ast.ts';

const typedName = /'[A-Z][\dA-Za-z]*[a-z][\dA-Za-z]*'/u;

export const noNamesInSql = defineRule({
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      passName:
        "Pass {{name}} into the query from its schema, so that renaming or adding one can't miss this place.",
    },
  },
  create: (context) => {
    const check = (node: ESTree.TaggedTemplateExpression | ESTree.CallExpression) => {
      for (const { node: part, text } of sqlParts(node)) {
        const [name] = typedName.exec(text) ?? [];
        if (name !== undefined) {
          context.report({ node: part, messageId: 'passName', data: { name } });
        }
      }
    };

    return { TaggedTemplateExpression: check, CallExpression: check };
  },
});
