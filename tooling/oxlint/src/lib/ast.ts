import type { ESTree } from 'vite-plus/lint/plugins';

export type Node = ESTree.Node;

const functionTypes = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
]);

export const isFunction = (node: Node): node is ESTree.Function | ESTree.ArrowFunctionExpression =>
  functionTypes.has(node.type);

const unchained = (node: Node | null | undefined) =>
  node?.type === 'ChainExpression' ? node.expression : node;

export const memberName = (node: Node | null | undefined): string | undefined => {
  const member = unchained(node);
  return member?.type === 'MemberExpression' &&
    !member.computed &&
    member.property.type === 'Identifier'
    ? member.property.name
    : undefined;
};

export const objectName = (node: Node | null | undefined): string | undefined => {
  const member = unchained(node);
  return member?.type === 'MemberExpression' && member.object.type === 'Identifier'
    ? member.object.name
    : undefined;
};

export const isCallOf = (
  node: Node | null | undefined,
  { object, property }: { readonly object: string; readonly property: string },
): node is ESTree.CallExpression =>
  node?.type === 'CallExpression' &&
  objectName(node.callee) === object &&
  memberName(node.callee) === property;

export const propertyKey = (node: Node): string | undefined => {
  if (node.type !== 'Property' || node.computed) {
    return undefined;
  }
  if (node.key.type === 'Identifier') {
    return node.key.name;
  }
  return node.key.type === 'Literal' && typeof node.key.value === 'string'
    ? node.key.value
    : undefined;
};

export const enclosingFunction = (node: Node): Node | undefined => {
  for (let current = node.parent; current !== null; current = current.parent) {
    if (isFunction(current)) {
      return current;
    }
  }
  return undefined;
};

export const hasBlankLineBetween = (text: string, from: number, to: number): boolean =>
  /\n[ \t]*\r?\n/u.test(text.slice(from, to));
