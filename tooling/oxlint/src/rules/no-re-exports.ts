import { defineRule } from 'vite-plus/lint/plugins';

export const noReExports = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { importDirectly: 'Import from the file that defines it instead of re-exporting.' },
  },
  create: (context) => {
    const imported = new Set<string>();
    return {
      ImportDeclaration: (node) => {
        for (const specifier of node.specifiers) {
          imported.add(specifier.local.name);
        }
      },
      ExportAllDeclaration: (node) => {
        context.report({ node, messageId: 'importDirectly' });
      },
      ExportNamedDeclaration: (node) => {
        const reExportsImport = node.specifiers.some(
          (specifier) =>
            specifier.local.type === 'Identifier' && imported.has(specifier.local.name),
        );
        if (node.source !== null || reExportsImport) {
          context.report({ node, messageId: 'importDirectly' });
        }
      },
      ExportDefaultDeclaration: (node) => {
        if (node.declaration.type === 'Identifier' && imported.has(node.declaration.name)) {
          context.report({ node, messageId: 'importDirectly' });
        }
      },
    };
  },
});
