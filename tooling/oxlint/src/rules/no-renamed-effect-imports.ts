import { defineRule } from 'vite-plus/lint/plugins';

function isEffectSource(source: string) {
  return source === 'effect' || source.startsWith('effect/');
}

export const noRenamedEffectImports = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      keepName:
        "Import Effect's `{{name}}` under its own name. Reach a native global of the same name through `globalThis`.",
    },
  },
  create: (context) => ({
    ImportSpecifier: (node) => {
      const declaration = node.parent;
      const imported =
        node.imported.type === 'Identifier' ? node.imported.name : node.imported.value;
      if (
        declaration.type !== 'ImportDeclaration' ||
        !isEffectSource(declaration.source.value) ||
        node.local.name === imported
      ) {
        return;
      }

      context.report({ node, messageId: 'keepName', data: { name: imported } });
    },
  }),
});
