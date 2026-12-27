import { tester } from '#lib/tester.ts';

import { nameLayersWithLayerSuffix } from './name-layers-with-layer-suffix.ts';

tester.run('name-layers-with-layer-suffix', nameLayersWithLayerSuffix, {
  valid: [
    'const TodoPageLayer = Layer.mergeAll(a, b);',
    'const TodoFormLayer = CreateTodo.layer;',
    'const AppTestLayer = (url) => Router.memory({ url }).pipe(Layer.provide(x));',
    'function AppTestLayer(url) { return Router.memory({ url }).pipe(Layer.provide(x)); }',
    'const fiber = Layer.launch(MainLayer);',
    'const main = mount.pipe(Layer.provide(A.layer), Layer.launch);',
    'const fiber = A.layer.pipe(Layer.launch);',
    'const todos = Ref.make([]);',
    'const isLayer = Layer.isLayer(value);',
    'const count = config.layerCount;',
  ],
  invalid: [
    'const silentBackend = Layer.effect(AppRpcClient, make);',
    'const Backend = TodoService.layer.pipe(Layer.provide(x));',
    'const Serialization = RpcSerialization.layerNdjson;',
    'const Main = BrowserHost.mount(App, props, root).pipe(Layer.provide(x));',
    'const Handlers = TodoRpcs.toLayer(make);',
    'const Safe = x.pipe(Layer.orDie);',
    'const Unwrapped = effect.pipe(Layer.unwrap);',
    'const Built = () => {\n  const a = 1;\n  return Layer.succeed(A, a);\n};',
    'function Declared(a) { return Layer.succeed(A, a); }',
    'const Nothing = Layer.empty;',
    'const Mocked = Layer.mock(A)({});',
  ].map((code) => ({ code, errors: [{ messageId: 'nameLayer' }] })),
});

tester.run('name-layers-with-layer-suffix statics', nameLayersWithLayerSuffix, {
  valid: [
    'class A { static layer = Layer.effect(A, make); }',
    'class A { static layerHttp = Layer.effect(A, make); }',
    'class A { static key = 1; }',
    'class A { static layer = this.toLayer(make); }',
  ],
  invalid: [
    { code: 'class A { static Live = Layer.empty; }', errors: [{ messageId: 'nameStaticLayer' }] },
    {
      code: 'class A { static live = this.toLayer(make); }',
      errors: [{ messageId: 'nameStaticLayer' }],
    },
    { code: 'class A { static http = this.layer; }', errors: [{ messageId: 'nameStaticLayer' }] },
  ],
});

tester.run('name-layers-with-layer-suffix suggestion', nameLayersWithLayerSuffix, {
  valid: [],
  invalid: [
    {
      code: 'const todoLayer = Layer.succeed(A, a);',
      errors: [{ messageId: 'nameLayer', data: { name: 'Todo' } }],
    },
  ],
});
