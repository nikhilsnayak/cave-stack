import { tester } from '#lib/tester.ts';

import { noDataFirstCalls } from './no-data-first-calls.ts';

tester.run('no-data-first-calls', noDataFirstCalls, {
  valid: [
    'maybe.pipe(Option.map((a) => a + 1));',
    'MainLayer.pipe(Layer.launch, Effect.runFork);',
    'Array.map(xs, (x) => x + 1);',
    'Stream.flatMap((x) => s, { concurrency: 2 });',
    "Effect.catchTag('A', () => b);",
    'Effect.forkChild({ startImmediately: true });',
    'Effect.provideService(CurrentUser, user);',
    "HttpClientRequest.setHeader('request-id', id);",
  ],
  invalid: [
    'Option.match(maybe, { onNone: () => 0, onSome: (a) => a });',
    'Effect.map(task, (a) => a + 1);',
    'AsyncResult.match(result, { onInitial, onFailure, onSuccess });',
    'Layer.launch(MainLayer);',
    'Option.getOrNull(maybe);',
    'Layer.merge(a, b);',
    'Layer.provide(a, b);',
    'Option.contains(maybe, 1);',
    'Option.getOrThrow(maybe);',
    'Effect.provideService(task, CurrentUser, user);',
    'Atom.map(clockAtom, startOfMinute);',
    "HttpClientRequest.setHeader(request, 'request-id', id);",
  ].map((code) => ({ code, errors: [{ messageId: 'usePipe' }] })),
});
