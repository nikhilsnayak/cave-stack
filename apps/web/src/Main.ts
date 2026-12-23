import { AppRpcClient } from '@cave-stack/client-runtime/AppRpcClient';
import { Effect, Layer } from 'effect';
import { FetchHttpClient } from 'effect/http';
import { Router } from 'effect/ui';
import { BrowserHost, BrowserRouter } from 'effect/ui/html';

import { App } from './App.ts';
import { AppRoute } from './Routes.ts';

import './Global.css';

const root = document.querySelector('#app');
if (root === null) {
  throw new Error('Missing app element');
}

const MainLayer = BrowserHost.mount(App, Router.props(AppRoute), root).pipe(
  Layer.provide([BrowserRouter.layer({ routes: AppRoute }), AppRpcClient.layerHttp]),
  Layer.provide(FetchHttpClient.layer),
);

MainLayer.pipe(Layer.launch, Effect.runFork);
