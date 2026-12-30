import { tester } from '#lib/tester.ts';

import { noMarkupFunctions } from './no-markup-functions.ts';

const errors = [{ messageId: 'useFragment' }];
const languageOptions = { parserOptions: { lang: 'ts' } } as const;

tester.run('no-markup-functions', noMarkupFunctions, {
  valid: [
    'const TodoItem = Html.component(TodoItemLogic).make({ view: (h) => h.li });',
    'const row = AppDef.fragment((h, todo) => h.li.children(todo.title));',
    'const todoView = AppDef.view((h, model) => h.ul);',
    'Scene.make(Collapsible, {}, { slots: (h) => ({ summary: h.h3.children("Links") }) });',
    'function failureMessage(failure) { return failure.title; }',
    { code: 'function book(date: Html.Head) {}', languageOptions },
  ],
  invalid: [
    { code: 'const parts = { row(h, todo) { return h.li.children(todo.title); } };', errors },
    { code: 'function row(h, todo) { return h.li.children(todo.title); }', errors },
    { code: 'const row = (h, todo) => h.li.children(todo.title);', errors },
    { code: 'const parts = { row: (h, todo) => h.li.children(todo.title) };', errors },
    { code: 'const row = memoize((h, todo) => h.li.children(todo.title));', errors },
    {
      code: 'function Card<M>(html: Html.H<M>) { return html.section; }',
      languageOptions,
      errors,
    },
  ],
});
