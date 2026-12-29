import type { ESTree } from 'vite-plus/lint/plugins';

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

export function enclosingFunction(node: Node): Node | undefined {
  for (let current = node.parent; current !== null; current = current.parent) {
    if (isFunction(current)) {
      return current;
    }
  }
  return undefined;
}

export function hasBlankLineBetween({
  text,
  from,
  to,
}: {
  readonly text: string;
  readonly from: number;
  readonly to: number;
}): boolean {
  return /\n[ \t]*\r?\n/u.test(text.slice(from, to));
}
