import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import { TodoLayer } from '@cave-stack/client-runtime/modules/Todo';
import { Router } from '@effect/ui';
import { DevTools } from '@effect/ui-devtools';
import { BrowserHost, BrowserRouter } from '@effect/ui/html';
import { Effect, Layer } from 'effect';
import { FetchHttpClient } from 'effect/http';

import { App } from './App.ts';
import { AppRoute } from './Routes.ts';

import './Global.css';

const backendUrl = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:1337';
const AppLayer = TodoLayer.pipe(
  Layer.provide(AppRpcClient.layerHttp(backendUrl)),
  Layer.provide(FetchHttpClient.layer),
);
const root = document.getElementById('app');
if (!root) {
  throw new Error('Missing app element');
}
const Main = BrowserHost.mount(App, Router.props(AppRoute), root).pipe(
  Layer.provide(BrowserRouter.layer({ routes: AppRoute })),
  Layer.provide(AppLayer),
  Layer.provide(import.meta.env.DEV ? DevTools.layer({ position: 'BottomRight' }) : Layer.empty),
);

Layer.launch(Main).pipe(Effect.runFork);
