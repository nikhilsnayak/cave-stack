import { defineRule, type ESTree } from 'vite-plus/lint/plugins';

import { isFunction, memberName, type Node } from '#lib/ast.ts';

const serviceName =
  /(?:Service|^(?:Clock|Digest|FileSystem|HttpClient|Kdf|KeyValueStore|Mac|Router|RpcClient|SecureRandom|SqlClient))$/u;

function typeName(node: Node): string | undefined {
  if (node.type === 'Identifier') {
    return node.name;
  }
  return node.type === 'TSQualifiedName' ? node.right.name : memberName(node);
}

const wrappers = new Set(['Array', 'Option', 'Partial', 'Readonly', 'ReadonlyArray', 'Required']);

function isServiceIndex(node: Node) {
  return (
    node.type === 'TSIndexedAccessType' &&
    node.indexType.type === 'TSLiteralType' &&
    node.indexType.literal.type === 'Literal' &&
    node.indexType.literal.value === 'Service'
  );
}

function declaredTypes(program: ESTree.Program): ReadonlyMap<string, Node> {
  return new Map(
    program.body.flatMap((statement): ReadonlyArray<readonly [string, Node]> => {
      const declaration =
        statement.type === 'ExportNamedDeclaration' ? statement.declaration : statement;
      if (declaration?.type === 'TSInterfaceDeclaration') {
        return [[declaration.id.name, declaration]];
      }
      return declaration?.type === 'TSTypeAliasDeclaration'
        ? [[declaration.id.name, declaration.typeAnnotation]]
        : [];
    }),
  );
}

function holdsService(node: Node | null | undefined, types: ReadonlyMap<string, Node>): boolean {
  if (node === null || node === undefined) {
    return false;
  }
  const name = typeName(node);
  if (name !== undefined) {
    const others = new Map([...types].filter(([declared]) => declared !== name));
    return serviceName.test(name) || holdsService(types.get(name), others);
  }
  if (node.type === 'TSTypeReference') {
    return wrappers.has(typeName(node.typeName) ?? '')
      ? holdsService(node.typeArguments?.params[0], types)
      : holdsService(node.typeName, types);
  }
  if (node.type === 'TSInterfaceDeclaration') {
    return (
      holdsService(node.body, types) ||
      node.extends.some(({ expression }) => holdsService(expression, types))
    );
  }
  if (node.type === 'TSTypeLiteral' || node.type === 'TSInterfaceBody') {
    const members = node.type === 'TSTypeLiteral' ? node.members : node.body;
    return members.some(
      (member) =>
        member.type === 'TSPropertySignature' &&
        holdsService(member.typeAnnotation?.typeAnnotation, types),
    );
  }
  if (node.type === 'TSUnionType' || node.type === 'TSIntersectionType') {
    return node.types.some((type) => holdsService(type, types));
  }
  return isServiceIndex(node);
}

function annotationOf(parameter: Node): Node | null | undefined {
  if (parameter.type === 'TSParameterProperty') {
    return annotationOf(parameter.parameter);
  }
  if (parameter.type === 'AssignmentPattern') {
    return annotationOf(parameter.left);
  }
  return 'typeAnnotation' in parameter && parameter.typeAnnotation?.type === 'TSTypeAnnotation'
    ? parameter.typeAnnotation.typeAnnotation
    : undefined;
}

export const noServiceParameters = defineRule({
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      getService:
        'Get the service with `yield*` in the service that uses it. A dependency is never a parameter.',
    },
  },
  create: (context) => {
    const types = declaredTypes(context.sourceCode.ast);
    const check = (node: Node) => {
      if (!isFunction(node)) {
        return;
      }
      for (const parameter of node.params) {
        if (holdsService(annotationOf(parameter), types)) {
          context.report({ node: parameter, messageId: 'getService' });
        }
      }
    };

    return {
      FunctionDeclaration: check,
      FunctionExpression: check,
      ArrowFunctionExpression: check,
    };
  },
});
