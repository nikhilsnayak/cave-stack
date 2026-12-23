import { defineRule } from 'vite-plus/lint/plugins';

import { memberName, objectName } from '#lib/ast.ts';

const pipeSources = new Set(['effect', 'effect/Function']);

export const noPipeImport = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { usePipeMethod: 'Call `.pipe(...)` on the value instead of importing `pipe`.' },
  },
  create: (context) => {
    const functionModules = new Set<string>();
    return {
      ImportDeclaration: (node) => {
        if (!pipeSources.has(node.source.value)) {
          return;
        }
        for (const specifier of node.specifiers) {
          const imported =
            specifier.type === 'ImportSpecifier' && specifier.imported.type === 'Identifier'
              ? specifier.imported.name
              : undefined;
          if (imported === 'pipe') {
            context.report({ node: specifier, messageId: 'usePipeMethod' });
          }
          if (
            imported === 'Function' ||
            (specifier.type === 'ImportNamespaceSpecifier' &&
              node.source.value === 'effect/Function')
          ) {
            functionModules.add(specifier.local.name);
          }
        }
      },
      MemberExpression: (node) => {
        if (memberName(node) === 'pipe' && functionModules.has(objectName(node) ?? '')) {
          context.report({ node, messageId: 'usePipeMethod' });
        }
      },
    };
  },
});
