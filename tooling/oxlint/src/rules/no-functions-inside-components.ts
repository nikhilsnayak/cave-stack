import { defineRule } from 'vite-plus/lint/plugins';

import {
  enclosingFunction,
  isEffectFunction,
  isFunction,
  type Node,
  propertyKey,
} from '#lib/ast.ts';

function isUpdateContext(parameter: Node | undefined) {
  return (
    parameter?.type === 'ObjectPattern' &&
    parameter.properties.some((property) => propertyKey(property) === 'model')
  );
}

function componentParameter(node: Node): 'h' | '$' | undefined {
  for (
    let current = enclosingFunction(node);
    current !== undefined;
    current = enclosingFunction(current)
  ) {
    const [first] = isFunction(current) ? current.params : [];
    if (first?.type === 'Identifier' && (first.name === 'h' || first.name === '$')) {
      return first.name;
    }
    if (isUpdateContext(first)) {
      return '$';
    }
  }
  return undefined;
}

function holdsFunction(node: Node): boolean {
  if (node.type === 'ObjectExpression') {
    return node.properties.some(
      (property) => property.type === 'Property' && holdsFunction(property.value),
    );
  }
  return isFunction(node) || (node.type === 'CallExpression' && isEffectFunction(node));
}

export const noFunctionsInsideComponents = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      h: 'Write markup inline or make it a component, and move a calculation out of the view. Pass event handlers inline. A function inside a view has no props, cases or tests.',
      $: 'Share update steps with `Def.update` and `$.combine`, or move the calculation out of `update`. Build a Command and its result messages in a module-level function.',
    },
  },
  create: (context) => ({
    VariableDeclarator: (node) => {
      if (node.init === null || !holdsFunction(node.init)) {
        return;
      }
      const messageId = componentParameter(node);
      if (messageId !== undefined) {
        context.report({ node, messageId });
      }
    },
  }),
});
