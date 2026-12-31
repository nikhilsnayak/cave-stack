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

function isLayerOwner(node: Node) {
  return (
    /^[A-Z]/u.test(objectName(node) ?? '') ||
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

function isLayerMember(node: Node) {
  return (
    isLayerFunction(node) || (isLayerOwner(node) && layerProperty.test(memberName(node) ?? ''))
  );
}

function isLayerSource(node: Node) {
  return node.type === 'CallExpression'
    ? isLayerMember(node.callee) ||
        (node.callee.type === 'CallExpression' && isLayerFunction(node.callee.callee))
    : node.type === 'MemberExpression' && isLayerMember(node);
}

function isLayerExpression(node: Node) {
  return node.type === 'CallExpression' && memberName(node.callee) === 'pipe'
    ? isLayerStep(node.arguments.at(-1))
    : isLayerSource(node);
}

function returnedExpression(init: Node) {
  if (init.type !== 'ArrowFunctionExpression' && init.type !== 'FunctionDeclaration') {
    return init;
  }
  if (init.body?.type !== 'BlockStatement') {
    return init.body ?? undefined;
  }
  const last = init.body.body.at(-1);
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
