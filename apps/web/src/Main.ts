import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import { TodoLayer } from '@cave-stack/client-runtime/modules/Todo/Todos';
import { Effect, Layer } from 'effect';
import { FetchHttpClient } from 'effect/http';
import { Router } from 'effect/ui';
import { BrowserHost, BrowserRouter } from 'effect/ui/html';

import { App } from './App.ts';
import { AppRoute } from './Routes.ts';

import './Global.css';

const backendUrl = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:1337';

const root = document.getElementById('app');
if (!root) {
  throw new Error('Missing app element');
}

const Main = BrowserHost.mount(App, Router.props(AppRoute), root).pipe(
  Layer.provide([BrowserRouter.layer({ routes: AppRoute }), TodoLayer]),
  Layer.provide(AppRpcClient.layerHttp(backendUrl)),
  Layer.provide(FetchHttpClient.layer),
);

Layer.launch(Main).pipe(Effect.runFork);
