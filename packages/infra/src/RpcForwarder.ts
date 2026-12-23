import { rpcPath } from '@cave-stack/contracts/AppRpcs';
import { env } from 'cloudflare:workers';

const isRpcRequest = (request: Request) => {
  const { pathname } = new URL(request.url);
  // oxlint-disable-next-line effecttsgo/prefer-effect-string -- a plain Worker that doesn't depend on Effect
  return pathname === rpcPath || pathname.startsWith(`${rpcPath}/`);
};

export default {
  fetch: (request) =>
    isRpcRequest(request) ? env.BACKEND.fetch(request) : new Response(null, { status: 404 }),
} satisfies ExportedHandler;
