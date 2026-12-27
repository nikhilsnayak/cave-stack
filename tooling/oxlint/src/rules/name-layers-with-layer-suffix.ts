import { defineRule } from 'vite-plus/lint/plugins';

import { memberName, objectName, type Node } from '#lib/ast.ts';

const layerName = /^[A-Z]\w*Layer$/u;

const layerProperty = /^(?:to)?[Ll]ayer/u;

const nonLayerFunctions = new Set([
  'isLayer',
  'build',
  'buildWithScope',
  'buildWithMemoMap',
  'launch',
  'makeMemoMap',
  'makeMemoMapUnsafe',
  'forkMemoMap',
  'forkMemoMapUnsafe',
]);

function isPascalCase(name: string | undefined) {
  return name !== undefined && /^[A-Z]/u.test(name);
}

function isLayerOwner(node: Node) {
  return (
    isPascalCase(objectName(node)) ||
    (node.type === 'MemberExpression' && node.object.type === 'ThisExpression')
  );
}

function isLayerFunction(node: Node) {
  return objectName(node) === 'Layer' && !nonLayerFunctions.has(memberName(node) ?? '');
}

function isLayerStep(node: Node | undefined) {
  return (
    node !== undefined &&
    (isLayerFunction(node) || (node.type === 'CallExpression' && isLayerFunction(node.callee)))
  );
}

function isLayerSource(node: Node) {
  if (node.type === 'MemberExpression') {
    return (
      isLayerFunction(node) || (isLayerOwner(node) && layerProperty.test(memberName(node) ?? ''))
    );
  }
  if (node.type !== 'CallExpression') {
    return false;
  }
  return (
    isLayerFunction(node.callee) ||
    (node.callee.type === 'CallExpression' && isLayerFunction(node.callee.callee)) ||
    (isLayerOwner(node.callee) && layerProperty.test(memberName(node.callee) ?? ''))
  );
}

function isLayerExpression(node: Node) {
  return node.type === 'CallExpression' && memberName(node.callee) === 'pipe'
    ? isLayerStep(node.arguments.at(-1))
    : isLayerSource(node);
}

function returnedExpression(node: Node) {
  if (node.type !== 'ArrowFunctionExpression' && node.type !== 'FunctionDeclaration') {
    return node;
  }
  if (node.body?.type !== 'BlockStatement') {
    return node.body ?? undefined;
  }
  const last = node.body.body.at(-1);
  return last?.type === 'ReturnStatement' ? (last.argument ?? undefined) : undefined;
}

const staticLayerName = /^layer(?:[A-Z]\w*)?$/u;

function capitalize(name: string) {
  return name.charAt(0).toUpperCase() + name.slice(1);
}

export const nameLayersWithLayerSuffix = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      nameLayer: 'Name a Layer in PascalCase ending in `Layer`, such as `{{name}}Layer`.',
      nameStaticLayer: 'Name a static Layer `layer`, plus `layer<Variant>` for each further one.',
    },
  },
  create: (context) => {
    const check = (id: Node | null, value: Node | null) => {
      if (id?.type !== 'Identifier' || value === null || layerName.test(id.name)) {
        return;
      }
      const expression = returnedExpression(value);
      if (expression === undefined || !isLayerExpression(expression)) {
        return;
      }

      context.report({
        node: id,
        messageId: 'nameLayer',
        data: { name: capitalize(id.name.replace(/Layer$/u, '')) },
      });
    };

    return {
      PropertyDefinition: (node) => {
        const { key, value } = node;
        if (
          !node.static ||
          key.type !== 'Identifier' ||
          value === null ||
          staticLayerName.test(key.name) ||
          !isLayerExpression(value)
        ) {
          return;
        }

        context.report({ node: key, messageId: 'nameStaticLayer' });
      },
      VariableDeclarator: ({ id, init }) => {
        check(id, init);
      },
      FunctionDeclaration: (node) => {
        check(node.id, node);
      },
    };
  },
});
