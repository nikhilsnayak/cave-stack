import { Router } from '@effect/ui';
import { DevTools } from '@effect/ui-devtools';
import { BrowserHost, BrowserRouter } from '@effect/ui/html';
import { Effect, Fiber, Layer } from 'effect';
import { FetchHttpClient } from 'effect/http';
import { RpcClient, RpcSerialization } from 'effect/rpc';

import { App } from './App.ts';
import { AppRoute } from './Routes.ts';

import './Global.css';

const backendUrl = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:1337';
const protocol = RpcClient.layerProtocolHttp({ url: new URL('/rpc', backendUrl).href }).pipe(
  Layer.provide(RpcSerialization.layerNdjson),
  Layer.provide(FetchHttpClient.layer),
);
const root = document.getElementById('app');
if (!root) {
  throw new Error('Missing app element');
}
const app = BrowserHost.mount(App, Router.props(AppRoute), root).pipe(
  Layer.provide(BrowserRouter.layer({ routes: AppRoute })),
  Layer.provide(protocol),
  Layer.provide(import.meta.env.DEV ? DevTools.layer({ position: 'BottomRight' }) : Layer.empty),
  Layer.launch,
  Effect.runFork,
);
import.meta.hot?.dispose(() => Effect.runPromise(Fiber.interrupt(app)));
