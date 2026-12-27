import { D1 } from '@alchemy.run/cloudflare-runtime/core/bindings';
import {
  type ConnectInfo,
  getPlatformProxy,
} from '@alchemy.run/cloudflare-runtime/core/platform-proxy';
import { Array, Effect } from 'effect';
import type { TestProject } from 'vite-plus/test/node';

declare module 'vite-plus/test' {
  interface ProvidedContext {
    readonly localD1: ConnectInfo;
  }
}

export default function startLocalD1(project: TestProject) {
  return Effect.gen(function* () {
    const proxy = yield* Effect.promise(() =>
      getPlatformProxy({
        bindings: Array.makeBy(project.config.maxWorkers, (index) =>
          D1.local({ binding: String(index + 1) }),
        ),
      }),
    );
    project.provide('localD1', proxy.connectInfo);

    return proxy.dispose;
  }).pipe(Effect.runPromise);
}
