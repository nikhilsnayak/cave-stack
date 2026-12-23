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

const isPascalCase = (name: string | undefined) => name !== undefined && /^[A-Z]/u.test(name);

const isLayerOwner = (node: Node) =>
  isPascalCase(objectName(node)) ||
  (node.type === 'MemberExpression' && node.object.type === 'ThisExpression');

const isLayerFunction = (node: Node) =>
  objectName(node) === 'Layer' && !nonLayerFunctions.has(memberName(node) ?? '');

const isLayerStep = (node: Node | undefined) =>
  node !== undefined &&
  (isLayerFunction(node) || (node.type === 'CallExpression' && isLayerFunction(node.callee)));

const isLayerSource = (node: Node) => {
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
};

const isLayerExpression = (node: Node) =>
  node.type === 'CallExpression' && memberName(node.callee) === 'pipe'
    ? isLayerStep(node.arguments.at(-1))
    : isLayerSource(node);

const returnedExpression = (init: Node) => {
  if (init.type !== 'ArrowFunctionExpression') {
    return init;
  }
  if (init.body.type !== 'BlockStatement') {
    return init.body;
  }
  const last = init.body.body.at(-1);
  return last?.type === 'ReturnStatement' ? (last.argument ?? undefined) : undefined;
};

const staticLayerName = /^layer(?:[A-Z]\w*)?$/u;

const capitalize = (name: string) => name.charAt(0).toUpperCase() + name.slice(1);

export const nameLayersWithLayerSuffix = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      nameLayer: 'Name a Layer in PascalCase ending in `Layer`, such as `{{name}}Layer`.',
      nameStaticLayer: 'Name a static Layer `layer`, plus `layer<Variant>` for each further one.',
    },
  },
  create: (context) => ({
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
    VariableDeclarator: (node) => {
      const { id, init } = node;
      if (id.type !== 'Identifier' || init === null || layerName.test(id.name)) {
        return;
      }
      const expression = returnedExpression(init);
      if (expression === undefined || !isLayerExpression(expression)) {
        return;
      }

      context.report({
        node: id,
        messageId: 'nameLayer',
        data: { name: capitalize(id.name.replace(/Layer$/u, '')) },
      });
    },
  }),
});
