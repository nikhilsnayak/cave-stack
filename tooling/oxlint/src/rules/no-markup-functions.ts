import { defineRule } from 'vite-plus/lint/plugins';

import { isFunction, memberName, type Node, propertyKey } from '#lib/ast.ts';

const viewMethods = new Set(['fragment', 'view']);
const viewOptions = new Set(['slots', 'view']);

function takesMarkupBuilder(node: Node) {
  const [first] = isFunction(node) ? node.params : [];
  if (first?.type !== 'Identifier') {
    return false;
  }
  const type = first.typeAnnotation?.typeAnnotation;
  return (
    first.name === 'h' ||
    (type?.type === 'TSTypeReference' &&
      type.typeName.type === 'TSQualifiedName' &&
      type.typeName.right.name === 'H')
  );
}

function isPassedToEffectUi({ parent }: Node) {
  return parent?.type === 'CallExpression'
    ? viewMethods.has(memberName(parent.callee) ?? '')
    : parent?.type === 'Property' && viewOptions.has(propertyKey(parent) ?? '');
}

export const noMarkupFunctions = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      useFragment:
        'Write markup inline or make it a component. A component defined whole in web with `Html.component({ … })` may also use `Def.fragment`. A plain function that takes `h` is not allowed.',
    },
  },
  create: (context) => {
    const check = (node: Node) => {
      if (takesMarkupBuilder(node) && !isPassedToEffectUi(node)) {
        context.report({ node, messageId: 'useFragment' });
      }
    };

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
});
