import { defineRule } from 'vite-plus/lint/plugins';

import { memberName, objectName } from '#lib/ast.ts';

export const noModelSpread = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      evolve:
        'Change fields of the Model with `$.evolve`, not with a spread. A union Model has none: match it and pass `$.set` the case changed with `UiStruct.evolve`.',
    },
  },
  create: (context) => ({
    SpreadElement: (node) => {
      const { argument } = node;
      const isModel =
        argument.type === 'Identifier'
          ? argument.name === 'model'
          : objectName(argument) === '$' && memberName(argument) === 'model';
      if (isModel) {
        context.report({ node, messageId: 'evolve' });
      }
    },
  }),
});
