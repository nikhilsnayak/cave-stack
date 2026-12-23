import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { memberName, objectName, type Node } from '#lib/ast.ts';

const pascalCase = /^[A-Z][\dA-Za-z]*$/u;

const literalArguments = (node: ESTree.CallExpression): ReadonlyArray<Node | null> => {
  const name = objectName(node.callee) === 'Schema' ? memberName(node.callee) : undefined;
  const [values] = node.arguments;
  if (name === 'Literal') {
    return node.arguments;
  }
  return name === 'Literals' && values?.type === 'ArrayExpression' ? values.elements : [];
};

export const nameSchemaLiteralsInPascalCase = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { pascalCase: 'Write the schema literal `{{value}}` in PascalCase.' },
  },
  create: (context) => ({
    CallExpression: (node) => {
      for (const argument of literalArguments(node)) {
        if (
          argument?.type === 'Literal' &&
          typeof argument.value === 'string' &&
          !pascalCase.test(argument.value)
        ) {
          context.report({
            node: argument,
            messageId: 'pascalCase',
            data: { value: argument.value },
          });
        }
      }
    },
  }),
});
