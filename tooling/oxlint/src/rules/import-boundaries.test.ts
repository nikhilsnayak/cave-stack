import { join } from 'node:path';

import { tester } from '#lib/tester.ts';

import { importBoundaries, workspaceRoot } from './import-boundaries.ts';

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
const webMessage = "Only web's own modules import `@cave-stack/web/Routes`.";
const adapterMessage = 'Only wiring imports a Cloudflare adapter.';
const localD1Message = 'Only backend tests import the local D1.';
const contractsMessage = 'Contracts imports no workspace package.';
const libModuleMessage = '`lib/` never imports a module.';
const libWiringMessage = '`lib/` never imports a wiring file.';
const moduleWiringMessage =
  'The only wiring a module imports is `AppRpcClient.ts`, `AppRpcTestClient.ts` and `Routes.ts`.';
const vendorMessage = '`vendor/` is reference material. Never import from it.';

const todoPage = 'apps/web/src/modules/Todo/TodoPage.ts';
const todoPageLogic = 'packages/client-runtime/src/modules/Todo/TodoPageLogic.ts';
const todoService = 'apps/backend/src/modules/Todo/TodoService.ts';
const requestPolicy = 'packages/client-runtime/src/lib/rpc/RequestPolicy.ts';

tester.run('import-boundaries', importBoundaries, {
  valid: [
    allowed('alchemy.run.ts', 'alchemy/State'),
    allowed('alchemy.run.ts', '@cave-stack/backend/Backend'),
    allowed('alchemy.run.ts', '@cave-stack/infra/Compatibility'),
    allowed('apps/backend/Backend.ts', '@alchemy.run/cloudflare'),
    allowed('apps/backend/Backend.ts', './src/AppLayer.ts'),
    allowed('apps/backend/src/AppLayer.ts', '#lib/db/CloudflareD1.ts'),
    allowed('apps/backend/src/lib/db/CloudflareD1.ts', '@alchemy.run/cloudflare'),
    allowed('apps/backend/src/lib/db/LocalD1.ts', '@cloudflare/workers-types'),
    allowed(
      'apps/backend/src/lib/db/LocalD1Setup.ts',
      '@alchemy.run/cloudflare-runtime/core/platform-proxy',
    ),
    allowed('apps/backend/src/modules/Todo/TodoService.test.ts', '#lib/db/LocalD1.ts'),
    allowed('packages/infra/src/RpcForwarder.ts', 'cloudflare:workers'),
    allowed('packages/contracts/src/modules/Todo/Rpcs.ts', '#lib/RequestPolicy.ts'),
    allowed(todoPage, '@cave-stack/web/Routes'),
    allowed(todoPage, './TodoForm.ts'),
    allowed(todoPageLogic, '@cave-stack/client-runtime/AppRpcClient'),
    allowed(todoPageLogic, '@cave-stack/contracts/modules/Todo/Schemas'),
    allowed(requestPolicy, '@cave-stack/contracts/lib/RequestPolicy'),
    allowed('apps/web/src/App.ts', '#modules/Todo/TodoPage.ts'),
  ],
  invalid: [
    forbidden(todoService, '@alchemy.run/cloudflare', platformMessage),
    forbidden(todoService, 'alchemy', platformMessage),
    forbidden(todoPage, 'cloudflare:workers', platformMessage),
    forbidden(
      'packages/client-runtime/src/AppRpcClient.ts',
      '@cave-stack/backend/Backend',
      backendMessage,
    ),
    forbidden(todoPageLogic, '@cave-stack/web/Routes', webMessage),
    forbidden(todoService, '#lib/db/CloudflareD1.ts', adapterMessage),
    forbidden('apps/backend/src/lib/db/Backup.ts', './CloudflareD1.ts', adapterMessage),
    forbidden(todoService, '#lib/db/LocalD1.ts', localD1Message),
    forbidden(
      'packages/contracts/src/AppRpcs.ts',
      '@cave-stack/client-runtime/lib/rpc/RequestError',
      contractsMessage,
    ),
    forbidden(requestPolicy, '@cave-stack/contracts/modules/Todo/Schemas', libModuleMessage),
    forbidden(requestPolicy, '@cave-stack/contracts/AppRpcs', libWiringMessage),
    forbidden(todoPageLogic, '@cave-stack/contracts/AppRpcs', moduleWiringMessage),
    forbidden('scripts/sync-vendor.ts', '../vendor/effect/index.ts', vendorMessage),
    {
      filename: join(workspaceRoot, todoPageLogic),
      code: "import('@cave-stack/web/Routes');",
      errors: [{ message: webMessage }],
    },
    {
      filename: join(workspaceRoot, todoPageLogic),
      code: "export * from '@cave-stack/web/Routes';",
      errors: [{ message: webMessage }],
    },
  ],
});
