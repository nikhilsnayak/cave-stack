import { join } from 'node:path';

import { tester } from '#lib/tester.ts';
import { workspaceRoot } from '#lib/workspace-root.ts';

import { nameFoldersInKebabCase } from './name-folders-in-kebab-case.ts';

const code = 'export const seats = 1;';

tester.run('name-folders-in-kebab-case', nameFoldersInKebabCase, {
  valid: ['alchemy.run.ts', 'apps/web/src/app.ts', 'apps/web/src/modules/todo-list/item.ts'].map(
    (file) => ({ name: file, filename: join(workspaceRoot, file), code }),
  ),
  invalid: ['Todo', 'todoList', 'todo_list'].map((folder) => ({
    name: folder,
    filename: join(workspaceRoot, 'apps/web/src/modules', folder, 'item.ts'),
    code,
    errors: [{ message: `Name the folder \`${folder}\` in kebab-case.` }],
  })),
});
