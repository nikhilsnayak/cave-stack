import { defineRule } from 'vite-plus/lint/plugins';

import { memberName, propertyKey } from '#lib/ast.ts';

export const preferNullModel = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      useNull: 'A Model without state is `Schema.Null` with `init` returning `null`.',
    },
  },
  create: (context) => ({
    Property: (node) => {
      const model = node.value;
      if (
        propertyKey(node) !== 'model' ||
        model.type !== 'CallExpression' ||
        memberName(model.callee) !== 'Struct'
      ) {
        return;
      }
      const [fields, ...rest] = model.arguments;
      if (rest.length > 0 || fields?.type !== 'ObjectExpression' || fields.properties.length > 0) {
        return;
      }

      context.report({ node: model, messageId: 'useNull' });
    },
  }),
});
