import { relative, sep } from 'node:path';

import { defineRule } from 'vite-plus/lint/plugins';

import { workspaceRoot } from '#lib/workspace-root.ts';

const kebabCase = /^[\da-z]+(?:-[\da-z]+)*$/u;

export const nameFoldersInKebabCase = defineRule({
  meta: {
    type: 'suggestion',
    schema: [],
    messages: { renameFolder: 'Name the folder `{{folder}}` in kebab-case.' },
  },
  create: (context) => ({
    Program: (node) => {
      const folder = relative(workspaceRoot, context.filename)
        .split(sep)
        .slice(0, -1)
        .find((name) => !kebabCase.test(name));
      if (folder !== undefined) {
        context.report({ node, messageId: 'renameFolder', data: { folder } });
      }
    },
  }),
});
