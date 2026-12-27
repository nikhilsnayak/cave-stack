import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { isCallOf, memberName, objectName, propertyKey, type Node } from '#lib/ast.ts';

function returned(node: Node | undefined): Node | undefined {
  if (node?.type !== 'ArrowFunctionExpression') {
    return undefined;
  }
  if (node.body.type !== 'BlockStatement') {
    return node.body;
  }
  const [only, ...rest] = node.body.body;
  return rest.length === 0 && only?.type === 'ReturnStatement'
    ? (only.argument ?? undefined)
    : undefined;
}

function parameterName(node: Node | undefined) {
  return node?.type === 'ArrowFunctionExpression' && node.params[0]?.type === 'Identifier'
    ? node.params[0].name
    : undefined;
}

function isParameterOf(node: Node | null | undefined, fn: Node | undefined) {
  return node?.type === 'Identifier' && node.name === parameterName(fn);
}

function caseValue(cases: ESTree.ObjectExpression, name: string): Node | undefined {
  const found = cases.properties.find((property) => propertyKey(property) === name);
  return found?.type === 'Property' ? found.value : undefined;
}

function isEmptyArray(node: Node | undefined) {
  return node?.type === 'ArrayExpression' && node.elements.length === 0;
}

function isSingletonArray(node: Node | undefined) {
  return (
    node?.type === 'ArrayExpression' &&
    node.elements.length === 1 &&
    node.elements[0]?.type !== 'SpreadElement'
  );
}

function isEffectSucceed(node: Node | undefined) {
  return (
    (node?.type === 'MemberExpression' &&
      objectName(node) === 'Effect' &&
      memberName(node) === 'succeed') ||
    isCallOf(returned(node), { object: 'Effect', property: 'succeed' })
  );
}

function passesSuccessThrough(node: Node | undefined) {
  const body = returned(node);
  return (
    node?.type === 'MemberExpression' ||
    (isCallOf(body, { object: 'Effect', property: 'succeed' }) &&
      isParameterOf(body.arguments[0], node))
  );
}

function optionReplacement(cases: ESTree.ObjectExpression): string | undefined {
  const onNone = returned(caseValue(cases, 'onNone'));
  const onSome = caseValue(cases, 'onSome');
  const some = returned(onSome);
  if (isEmptyArray(onNone) && some?.type === 'ArrayExpression' && isSingletonArray(some)) {
    return isParameterOf(some.elements[0], onSome)
      ? undefined
      : '`Option.toArray` (after `Option.map`)';
  }
  if (isParameterOf(some, onSome)) {
    return undefined;
  }
  if (onNone?.type === 'Literal' && onNone.raw === 'null') {
    return '`Option.getOrNull` (after `Option.map`)';
  }
  if (onNone?.type === 'Identifier' && onNone.name === 'undefined') {
    return '`Option.getOrUndefined` (after `Option.map`)';
  }
  return undefined;
}

function resultReplacement(cases: ESTree.ObjectExpression): string | undefined {
  const onFailure = caseValue(cases, 'onFailure');
  const onSuccess = caseValue(cases, 'onSuccess');
  const failure = returned(onFailure);
  if (!isCallOf(failure, { object: 'Effect', property: 'fail' }) || !isEffectSucceed(onSuccess)) {
    return undefined;
  }
  return isParameterOf(failure.arguments[0], onFailure) && passesSuccessThrough(onSuccess)
    ? undefined
    : '`Effect.fromResult` (after `Result.map` or `Result.mapError`)';
}

function replacementFor(
  node: ESTree.CallExpression,
  cases: ESTree.ObjectExpression,
): string | undefined {
  if (isCallOf(node, { object: 'Option', property: 'match' })) {
    return optionReplacement(cases);
  }
  if (isCallOf(node, { object: 'Result', property: 'match' })) {
    return resultReplacement(cases);
  }
  return undefined;
}

export const preferNamedCombinators = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { useNamed: 'This rebuilds {{instead}}; call it instead.' },
  },
  create: (context) => ({
    CallExpression: (node) => {
      const cases = node.arguments.at(-1);
      if (cases?.type !== 'ObjectExpression') {
        return;
      }
      const instead = replacementFor(node, cases);
      if (instead === undefined) {
        return;
      }

      context.report({ node, messageId: 'useNamed', data: { instead } });
    },
  }),
});
