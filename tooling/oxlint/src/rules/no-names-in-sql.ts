import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { memberName, type Node, objectName, possibleValues, sqlParts } from '#lib/ast.ts';

const typedName = /'([A-Z][\dA-Za-z]*[a-z][\dA-Za-z]*)'/gu;
const wholeName = /^[A-Z][\dA-Za-z]*[a-z][\dA-Za-z]*$/u;
const fragmentCalls = new Set(['in', 'insert', 'update']);

interface TypedName {
  readonly node: Node;
  readonly name: string;
}

function namesInValue(node: Node | null): ReadonlyArray<TypedName> {
  return possibleValues(node).flatMap((value): ReadonlyArray<TypedName> => {
    if (value.type === 'ObjectExpression') {
      return value.properties.flatMap((property) =>
        property.type === 'Property' ? namesInValue(property.value) : [],
      );
    }
    if (value.type === 'ArrayExpression') {
      return value.elements.flatMap(namesInValue);
    }
    return value.type === 'Literal' &&
      typeof value.value === 'string' &&
      wholeName.test(value.value)
      ? [{ node: value, name: value.value }]
      : [];
  });
}

function namesInText(node: ESTree.TaggedTemplateExpression | ESTree.CallExpression) {
  return sqlParts(node).flatMap(({ node: part, text }) =>
    [...text.matchAll(typedName)].map(([, name = '']): TypedName => ({ node: part, name })),
  );
}

function namesInParameters({ tag, quasi }: ESTree.TaggedTemplateExpression) {
  return tag.type === 'Identifier' && tag.name === 'sql'
    ? quasi.expressions.flatMap((value) => namesInValue(value))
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
        report([...namesInText(node), ...namesInParameters(node)]);
      },
      CallExpression: (node) => {
        report([...namesInText(node), ...namesInFragment(node)]);
      },
    };
  },
});
