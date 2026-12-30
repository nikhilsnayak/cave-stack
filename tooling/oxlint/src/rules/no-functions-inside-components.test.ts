import { tester } from '#lib/tester.ts';

import { noFunctionsInsideComponents } from './no-functions-inside-components.ts';

tester.run('no-functions-inside-components', noFunctionsInsideComponents, {
  valid: [
    'x.make({ view: (h, { rows }) => h.ul.children(Array.map(rows, (row) => h.li.children(row))) });',
    'x.make({ view: (h) => { const page = h.section; return page; } });',
    'const startSave = PageDef.update(($) => $.set(Saving.make({})));',
    'x.make({ view: (h) => { const size = { width: 1 }; return h.p.children(size.width); } });',
    'const total = (lines) => lines.length;',
  ],
  invalid: [
    {
      code: 'x.make({ update: { Saved: ({ model }) => { const next = () => model; return next(); } } });',
      errors: [{ messageId: '$' }],
    },
    {
      code: 'x.make({ view: (h) => { const title = (words) => h.h1.children(words); return title(1); } });',
      errors: [{ messageId: 'h' }],
    },
    {
      code: 'x.make({ update: ($, message) => { const save = () => $.set(1); return save(); } });',
      errors: [{ messageId: '$' }],
    },
    {
      code: 'x.make({ update: { Saved: ($) => { const next = () => $.model; return next(); } } });',
      errors: [{ messageId: '$' }],
    },
    {
      code: 'x.make({ view: (h) => { const parts = { title: (words) => h.h1.children(words) }; return parts.title(1); } });',
      errors: [{ messageId: 'h' }],
    },
    {
      code: 'x.make({ update: ($) => { const save = Effect.fnUntraced(function* () { yield* wait; }); return save(); } });',
      errors: [{ messageId: '$' }],
    },
  ],
});
