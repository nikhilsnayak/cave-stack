import { posix, relative, resolve } from 'node:path';

import { defineRule } from 'vite-plus/lint/plugins';

import type { Node } from '#lib/ast.ts';

export const workspaceRoot = resolve(import.meta.dirname, '../../../..');

type Boundary = { readonly target: RegExp; readonly message: string } & (
  | { readonly onlyFrom: RegExp }
  | { readonly neverFrom: RegExp }
);

const boundaries: ReadonlyArray<Boundary> = [
  {
    target: /^vendor\//u,
    neverFrom: /^/u,
    message: '`vendor/` is reference material. Never import from it.',
  },
  {
    target: /^(?:@alchemy\.run\/|alchemy(?:\/|$)|cloudflare:|@cloudflare\/|packages\/infra\/)/u,
    onlyFrom:
      /^(?:alchemy\.run\.ts$|packages\/infra\/|apps\/backend\/(?:Backend\.ts$|src\/AppLayer\.ts$|src\/lib\/(?:.+\/)?Cloudflare[^/]*\.ts$|src\/lib\/db\/LocalD1(?:Setup)?\.ts$))/u,
    message:
      'Only alchemy.run.ts, backend wiring, Cloudflare adapters and the local test D1 import Alchemy, Cloudflare or infra.',
  },
  {
    target: /^apps\/backend\//u,
    onlyFrom: /^(?:alchemy\.run\.ts$|apps\/backend\/)/u,
    message: 'Only alchemy.run.ts imports the backend.',
  },
  {
    target: /^apps\/web\//u,
    onlyFrom: /^apps\/web\//u,
    message: "Only web's own modules import `@cave-stack/web/Routes`.",
  },
  {
    target: /^apps\/backend\/src\/lib\/(?:.+\/)?Cloudflare[^/]*$/u,
    onlyFrom: /^apps\/backend\/(?:Backend|src\/AppLayer)\.ts$/u,
    message: 'Only wiring imports a Cloudflare adapter.',
  },
  {
    target: /^apps\/backend\/src\/lib\/db\/LocalD1$/u,
    onlyFrom: /^apps\/backend\/.+\.test\.ts$/u,
    message: 'Only backend tests import the local D1.',
  },
  {
    target: /^(?:apps|packages(?!\/contracts\/)|tooling)\//u,
    neverFrom: /^packages\/contracts\//u,
    message: 'Contracts imports no workspace package.',
  },
  {
    target: /^(?:apps|packages)\/[^/]+\/src\/modules\//u,
    neverFrom: /^(?:apps|packages)\/[^/]+\/src\/lib\//u,
    message: '`lib/` never imports a module.',
  },
  {
    target: /^(?:apps|packages(?!\/infra\/))\/[^/]+\/src\/[^/]+$/u,
    neverFrom: /^(?:apps|packages)\/[^/]+\/src\/lib\//u,
    message: '`lib/` never imports a wiring file.',
  },
  {
    target: /^(?:apps|packages)\/[^/]+\/src\/(?!(?:AppRpcClient|AppRpcTestClient|Routes)$)[^/]+$/u,
    neverFrom: /^(?:apps|packages)\/[^/]+\/src\/modules\//u,
    message:
      'The only wiring a module imports is `AppRpcClient.ts`, `AppRpcTestClient.ts` and `Routes.ts`.',
  },
];

function crosses(boundary: Boundary, file: string) {
  return 'onlyFrom' in boundary ? !boundary.onlyFrom.test(file) : boundary.neverFrom.test(file);
}

const workspacePackages = new Map([
  ['backend', 'apps/backend'],
  ['web', 'apps/web'],
  ['client-runtime', 'packages/client-runtime'],
  ['contracts', 'packages/contracts'],
  ['infra', 'packages/infra'],
  ['oxlint-plugin', 'tooling/oxlint'],
]);

function resolveSpecifier(file: string, specifier: string) {
  if (specifier.startsWith('.')) {
    return posix.join(posix.dirname(file), specifier);
  }
  if (specifier.startsWith('#')) {
    const [owner = ''] = /^[^/]+\/[^/]+/u.exec(file) ?? [];
    return `${owner}/src/${specifier.slice(1)}`;
  }
  const [, name = '', exported = ''] = /^@cave-stack\/([^/]+)(?:\/(.+))?$/u.exec(specifier) ?? [];
  const owner = workspacePackages.get(name);
  return owner === undefined ? specifier : `${owner}/src/${exported}`;
}

export const importBoundaries = defineRule({
  meta: {
    type: 'problem',
    schema: [],
    messages: { forbidden: '{{message}}' },
  },
  create: (context) => {
    const file = relative(workspaceRoot, context.filename);

    const check = (source: Node | null) => {
      if (source?.type !== 'Literal' || typeof source.value !== 'string') {
        return;
      }
      const target = resolveSpecifier(file, source.value).replace(/\.ts$/u, '');
      for (const boundary of boundaries) {
        if (boundary.target.test(target) && crosses(boundary, file)) {
          context.report({
            node: source,
            messageId: 'forbidden',
            data: { message: boundary.message },
          });
        }
      }
    };

    return {
      ImportDeclaration: ({ source }) => {
        check(source);
      },
      ExportNamedDeclaration: ({ source }) => {
        check(source);
      },
      ExportAllDeclaration: ({ source }) => {
        check(source);
      },
      ImportExpression: ({ source }) => {
        check(source);
      },
    };
  },
});
