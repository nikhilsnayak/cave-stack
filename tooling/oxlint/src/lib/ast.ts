import type { Context, ESTree } from 'vite-plus/lint/plugins';

export type Node = ESTree.Node;

const functionTypes = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
]);

export function isFunction(node: Node): node is ESTree.Function | ESTree.ArrowFunctionExpression {
  return functionTypes.has(node.type);
}

function unchained(node: Node | null | undefined) {
  return node?.type === 'ChainExpression' ? node.expression : node;
}

export function memberName(node: Node | null | undefined): string | undefined {
  const member = unchained(node);
  return member?.type === 'MemberExpression' &&
    !member.computed &&
    member.property.type === 'Identifier'
    ? member.property.name
    : undefined;
}

export function objectName(node: Node | null | undefined): string | undefined {
  const member = unchained(node);
  return member?.type === 'MemberExpression' && member.object.type === 'Identifier'
    ? member.object.name
    : undefined;
}

export function isCallOf(
  node: Node | null | undefined,
  { object, property }: { readonly object: string; readonly property: string },
): node is ESTree.CallExpression {
  return (
    node?.type === 'CallExpression' &&
    objectName(node.callee) === object &&
    memberName(node.callee) === property
  );
}

export function propertyKey(node: Node): string | undefined {
  if (node.type !== 'Property' || node.computed) {
    return undefined;
  }
  if (node.key.type === 'Identifier') {
    return node.key.name;
  }
  return node.key.type === 'Literal' && typeof node.key.value === 'string'
    ? node.key.value
    : undefined;
}

const styleCondition = /^(?:default$|[:@])/u;

function isStyleCondition(node: Node) {
  return (
    node.type === 'Property' && (node.computed || styleCondition.test(propertyKey(node) ?? ''))
  );
}

export function rawValues(
  node: Node,
  isRaw: (value: string | number) => boolean,
): ReadonlyArray<Node> {
  if (node.type === 'ObjectExpression') {
    return node.properties.flatMap((property) =>
      property.type === 'Property' && isStyleCondition(property)
        ? rawValues(property.value, isRaw)
        : [],
    );
  }
  if (node.type === 'ConditionalExpression') {
    return [node.consequent, node.alternate].flatMap((value) => rawValues(value, isRaw));
  }
  if (node.type === 'LogicalExpression') {
    return [node.left, node.right].flatMap((value) => rawValues(value, isRaw));
  }
  if (node.type === 'UnaryExpression') {
    return rawValues(node.argument, isRaw);
  }
  if (node.type === 'TemplateLiteral') {
    return isRaw(node.quasis.map(({ value }) => value.raw).join('step')) ? [node] : [];
  }
  return node.type === 'Literal' &&
    isRaw(typeof node.value === 'number' ? node.value : String(node.value))
    ? [node]
    : [];
}

const effectFunctions = new Set(['fn', 'fnUntraced']);

export function isEffectFunction({ callee }: ESTree.CallExpression): boolean {
  return callee.type === 'CallExpression'
    ? isEffectFunction(callee)
    : objectName(callee) === 'Effect' && effectFunctions.has(memberName(callee) ?? '');
}

interface TextPart {
  readonly node: Node;
  readonly text: string;
}

export function textParts(node: Node | undefined): ReadonlyArray<TextPart> {
  if (node?.type === 'TemplateLiteral') {
    return node.quasis.map((quasi) => ({ node: quasi, text: quasi.value.raw }));
  }
  return node?.type === 'Literal' && typeof node.value === 'string'
    ? [{ node, text: node.value }]
    : [];
}

export function sqlParts(
  node: ESTree.TaggedTemplateExpression | ESTree.CallExpression,
): ReadonlyArray<TextPart> {
  if (node.type === 'TaggedTemplateExpression') {
    return node.tag.type === 'Identifier' && node.tag.name === 'sql' ? textParts(node.quasi) : [];
  }
  return isCallOf(node, { object: 'sql', property: 'unsafe' }) ? textParts(node.arguments[0]) : [];
}

export function enclosingFunction(node: Node): Node | undefined {
  for (let current = node.parent; current !== null; current = current.parent) {
    if (isFunction(current)) {
      return current;
    }
  }
  return undefined;
}

interface Neighbours {
  readonly context: Context;
  readonly previous: Node;
  readonly node: Node;
}

export function requireBlankLineBetween({ context, previous, node }: Neighbours) {
  const { text } = context.sourceCode;
  const [, from] = previous.range;
  const [to] = node.range;
  if (/\n[ \t]*\r?\n/u.test(text.slice(from, to))) {
    return;
  }

  const newline = text.indexOf('\n', from);
  context.report({
    node,
    messageId: 'separate',
    ...(newline !== -1 &&
      newline < to && {
        fix: (fixer) => fixer.insertTextAfterRange([newline, newline + 1], '\n'),
      }),
  });
}
