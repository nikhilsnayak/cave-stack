import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { memberName, type Node, objectName, sqlParts } from '#lib/ast.ts';

const typedName = /'([A-Z][\dA-Za-z]*[a-z][\dA-Za-z]*)'/gu;
const wholeName = /^[A-Z][\dA-Za-z]*[a-z][\dA-Za-z]*$/u;
const fragmentCalls = new Set(['in', 'insert', 'update']);

interface TypedName {
  readonly node: Node;
  readonly name: string;
}

function namesInText(node: ESTree.TaggedTemplateExpression | ESTree.CallExpression) {
  return sqlParts(node).flatMap(({ node: part, text }) =>
    [...text.matchAll(typedName)].map(([, name = '']): TypedName => ({ node: part, name })),
  );
}

function namesInValue(node: Node | null): ReadonlyArray<TypedName> {
  if (node?.type === 'ObjectExpression') {
    return node.properties.flatMap((property) =>
      property.type === 'Property' ? namesInValue(property.value) : [],
    );
  }
  if (node?.type === 'ConditionalExpression') {
    return [node.consequent, node.alternate].flatMap((value) => namesInValue(value));
  }
  if (node?.type === 'LogicalExpression') {
    return [node.left, node.right].flatMap((value) => namesInValue(value));
  }
  if (node?.type === 'ArrayExpression') {
    return node.elements.flatMap(namesInValue);
  }
  return node?.type === 'Literal' && typeof node.value === 'string' && wholeName.test(node.value)
    ? [{ node, name: node.value }]
    : [];
}

function namesInFragment({ callee, arguments: values }: ESTree.CallExpression) {
  return objectName(callee) === 'sql' && fragmentCalls.has(memberName(callee) ?? '')
    ? values.flatMap((value) => namesInValue(value))
    : [];
}

export const noNamesInSql = defineRule({
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      passName:
        "Pass '{{name}}' into the query from its schema, so that renaming or adding one can't miss this place.",
    },
  },
  create: (context) => {
    const report = (names: ReadonlyArray<TypedName>) => {
      for (const { node, name } of names) {
        context.report({ node, messageId: 'passName', data: { name } });
      }
    };

    return {
      TaggedTemplateExpression: (node) => {
        report(namesInText(node));
      },
      CallExpression: (node) => {
        report([...namesInText(node), ...namesInFragment(node)]);
      },
    };
  },
});
