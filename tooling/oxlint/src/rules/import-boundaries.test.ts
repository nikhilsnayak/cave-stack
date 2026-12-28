import { join } from 'node:path';

import { tester } from '#lib/tester.ts';
import { workspaceRoot } from '#lib/workspace-root.ts';

import { importBoundaries } from './import-boundaries.ts';

function allowed(file: string, specifier: string) {
  return {
    name: `${file} imports ${specifier}`,
    filename: join(workspaceRoot, file),
    code: `import { thing } from '${specifier}';`,
  };
}

function forbidden(file: string, specifier: string, message: string) {
  return {
    ...allowed(file, specifier),
    errors: [{ message }],
  };
}

const platformMessage =
  'Only alchemy.run.ts, backend wiring, Cloudflare adapters and the local test D1 import Alchemy, Cloudflare or infra.';
const backendMessage = 'Only alchemy.run.ts imports the backend.';
const webMessage = "Only web's own modules import `@cave-stack/web/routes`.";
const adapterMessage = 'Only wiring imports a Cloudflare adapter.';
const localD1Message = 'Only backend tests import the local D1.';
const contractsMessage = 'Contracts imports no workspace package.';
const libModuleMessage = '`lib/` never imports a module.';
const libWiringMessage = '`lib/` never imports a wiring file.';
const moduleWiringMessage =
  'The only wiring a module imports is `app-rpc-client.ts`, `app-rpc-test-client.ts` and `routes.ts`.';
const vendorMessage = '`vendor/` is reference material. Never import from it.';

const todoPage = 'apps/web/src/modules/todo/todo-page.ts';
const todoPageLogic = 'packages/client-runtime/src/modules/todo/todo-page-logic.ts';
const todoService = 'apps/backend/src/modules/todo/todo-service.ts';
const requestPolicy = 'packages/client-runtime/src/lib/rpc/request-policy.ts';

tester.run('import-boundaries', importBoundaries, {
  valid: [
    allowed('alchemy.run.ts', 'alchemy/State'),
    allowed('alchemy.run.ts', '@cave-stack/backend/backend'),
    allowed('alchemy.run.ts', '@cave-stack/infra/compatibility'),
    allowed('apps/backend/backend.ts', '@alchemy.run/cloudflare'),
    allowed('apps/backend/backend.ts', './src/app-layer.ts'),
    allowed('apps/backend/src/app-layer.ts', '#lib/db/cloudflare-d1.ts'),
    allowed('apps/backend/src/lib/db/cloudflare-d1.ts', '@alchemy.run/cloudflare'),
    allowed('apps/backend/src/lib/db/local-d1.ts', '@cloudflare/workers-types'),
    allowed(
      'apps/backend/src/lib/db/local-d1-setup.ts',
      '@alchemy.run/cloudflare-runtime/core/platform-proxy',
    ),
    allowed('apps/backend/src/modules/todo/todo-service.test.ts', '#lib/db/local-d1.ts'),
    allowed('packages/infra/src/rpc-forwarder.ts', 'cloudflare:workers'),
    allowed('packages/contracts/src/modules/todo/rpcs.ts', '#lib/request-policy.ts'),
    allowed(todoPage, '@cave-stack/web/routes'),
    allowed(todoPage, './todo-form.ts'),
    allowed(todoPageLogic, '@cave-stack/client-runtime/app-rpc-client'),
    allowed(todoPageLogic, '@cave-stack/contracts/modules/todo/schemas'),
    allowed(requestPolicy, '@cave-stack/contracts/lib/request-policy'),
    allowed('apps/web/src/app.ts', '#modules/todo/todo-page.ts'),
  ],
  invalid: [
    forbidden(todoService, '@alchemy.run/cloudflare', platformMessage),
    forbidden(todoService, 'alchemy', platformMessage),
    forbidden(todoPage, 'cloudflare:workers', platformMessage),
    forbidden(
      'packages/client-runtime/src/app-rpc-client.ts',
      '@cave-stack/backend/backend',
      backendMessage,
    ),
    forbidden(todoPageLogic, '@cave-stack/web/routes', webMessage),
    forbidden(todoService, '#lib/db/cloudflare-d1.ts', adapterMessage),
    forbidden('apps/backend/src/lib/db/backup.ts', './cloudflare-d1.ts', adapterMessage),
    forbidden(todoService, '#lib/db/local-d1.ts', localD1Message),
    forbidden(
      'packages/contracts/src/app-rpcs.ts',
      '@cave-stack/client-runtime/lib/rpc/request-error',
      contractsMessage,
    ),
    forbidden(requestPolicy, '@cave-stack/contracts/modules/todo/schemas', libModuleMessage),
    forbidden(requestPolicy, '@cave-stack/contracts/app-rpcs', libWiringMessage),
    forbidden(todoPageLogic, '@cave-stack/contracts/app-rpcs', moduleWiringMessage),
    forbidden('scripts/sync-vendor.ts', '../vendor/effect/index.ts', vendorMessage),
    {
      filename: join(workspaceRoot, todoPageLogic),
      code: "import('@cave-stack/web/routes');",
      errors: [{ message: webMessage }],
    },
    {
      filename: join(workspaceRoot, todoPageLogic),
      code: "export * from '@cave-stack/web/routes';",
      errors: [{ message: webMessage }],
    },
  ],
});
