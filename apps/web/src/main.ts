import { AppRpcClient } from '@cave-stack/client-runtime/app-rpc-client';
import { Effect, Layer } from 'effect';
import { FetchHttpClient } from 'effect/http';
import { Router } from 'effect/ui';
import { BrowserHost, BrowserRouter } from 'effect/ui/html';

import { App } from './app.ts';
import { AppRoute } from './routes.ts';

import './global.css';
// oxlint-disable-next-line import/no-unassigned-import -- styles the body, like the CSS above
import '#lib/theme/page.ts';

const reloadedForKey = 'reloadedFor';

window.addEventListener('vite:preloadError', ({ payload }) => {
  if (sessionStorage.getItem(reloadedForKey) !== payload.message) {
    sessionStorage.setItem(reloadedForKey, payload.message);
    location.reload();
  }
});

const root = document.querySelector('#app');
if (root === null) {
  throw new Error('Missing app element');
}

const MainLayer = BrowserHost.mount(App, Router.props(AppRoute), root).pipe(
  Layer.provide([BrowserRouter.layer({ routes: AppRoute }), AppRpcClient.layerHttp]),
  Layer.provide(FetchHttpClient.layer),
);

MainLayer.pipe(Layer.launch, Effect.runFork);
