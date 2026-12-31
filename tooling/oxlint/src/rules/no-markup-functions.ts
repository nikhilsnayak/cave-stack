import { defineRule } from 'vite-plus/lint/plugins';

import { isFunction, memberName, type Node, propertyKey } from '#lib/ast.ts';

const viewMethods = new Set(['fragment', 'view']);
const viewOptions = new Set(['slots', 'view']);

const primitiveTypes = new Set(['TSBooleanKeyword', 'TSNumberKeyword', 'TSStringKeyword']);

function isMarkupBuilder(parameter: Node): boolean {
  if (parameter.type === 'AssignmentPattern') {
    return isMarkupBuilder(parameter.left);
  }
  if (parameter.type === 'ObjectPattern') {
    return parameter.properties.some((property) => propertyKey(property) === 'h');
  }
  if (parameter.type !== 'Identifier') {
    return false;
  }
  const type = parameter.typeAnnotation?.typeAnnotation;
  if (type?.type === 'TSTypeReference') {
    const { typeName } = type;
    const name = typeName.type === 'TSQualifiedName' ? typeName.right : typeName;
    if (name.type === 'Identifier' && name.name === 'H') {
      return true;
    }
  }
  return parameter.name === 'h' && !primitiveTypes.has(type?.type ?? '');
}

function isPassedToEffectUi({ parent }: Node) {
  if (parent?.type === 'CallExpression') {
    return viewMethods.has(memberName(parent.callee) ?? '');
  }
  return (
    parent?.type === 'Property' &&
    viewOptions.has(propertyKey(parent) ?? '') &&
    parent.parent.parent?.type === 'CallExpression'
  );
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
      if (isFunction(node) && node.params.some(isMarkupBuilder) && !isPassedToEffectUi(node)) {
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
