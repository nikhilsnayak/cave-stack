import { tester } from '#lib/tester.ts';

import { nameTestHarnessesByKind } from './name-test-harnesses-by-kind.ts';

tester.run('name-test-harnesses-by-kind', nameTestHarnessesByKind, {
  valid: [
    'function* t() { const story = yield* Story.make(C, {}); }',
    'function* t() { const hostScene = yield* HtmlScene.make(C, {}); }',
    'function* t() { const s = yield* Other.make(C, {}); }',
  ],
  invalid: [
    {
      code: 'function* t() { const s = yield* Story.make(C, {}); }',
      errors: [{ messageId: 'nameByKind' }],
    },
    {
      code: 'function* t() { const sc = yield* HtmlScene.make(C, {}); }',
      errors: [{ messageId: 'nameByKind' }],
    },
  ],
});
