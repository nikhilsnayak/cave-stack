import { tester } from '#lib/tester.ts';

import { noEffectWrapper } from './no-effect-wrapper.ts';

tester.run('no-effect-wrapper', noEffectWrapper, {
  valid: [
    "const list = findOrders().pipe(dieOnDatabaseFailure('list'));",
    'const get = Effect.fnUntraced(function* (id) { return yield* findOrder(id); });',
    'const get = Effect.fnUntraced(function* () { const session = yield* CurrentSession; return session; });',
    'const list = Effect.fnUntraced(() => findOrders());',
    'const count = Effect.fnUntraced(function* () { return 1; });',
    'const list = Effect.fnUntraced(function* () { return yield findOrders(); });',
    'const list = other.fnUntraced(function* () { return yield* findOrders(); });',
  ],
  invalid: [
    {
      code: "const list = Effect.fnUntraced(function* () { return yield* findOrders(); }, dieOnDatabaseFailure('list'));",
      errors: [{ messageId: 'usePlainEffect' }],
    },
    {
      code: 'const list = Effect.fn(function* () { return yield* findOrders(); });',
      errors: [{ messageId: 'usePlainEffect' }],
    },
    {
      code: "const list = Effect.fn('list')(function* () { return yield* findOrders(); });",
      errors: [{ messageId: 'usePlainEffect' }],
    },
  ],
});
