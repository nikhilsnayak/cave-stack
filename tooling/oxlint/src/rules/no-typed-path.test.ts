import { tester } from '#lib/tester.ts';

import { noTypedPath } from './no-typed-path.ts';

const errors = [{ messageId: 'useRoute' }];
const languageOptions = { parserOptions: { lang: 'ts' } } as const;

tester.run('no-typed-path', noTypedPath, {
  valid: [
    "h.link.attr('href', `/icons/${name}.svg`);",
    "h.link.attr('href', '/logo.png?v=2');",
    "h.link.attr('href', '/favicon.png');",
    "h.a.attr('href', '//example.com/help');",
    'h.a.attrs({ href: AppRoute.Help.href() });',
    "h.a.attrs({ href: '#main' });",
    "h.a.attr('href', AppRoute.Help.href());",
    "h.a.attr('title', '/help');",
    'router.navigate(AppRoute.Help.href());',
    "h.a.attr('href', `${origin}/help`);",
  ],
  invalid: [
    { code: "h.a.attr('href', path ?? '/');", errors },
    { code: "h.a.attr('href', '/help#v1.2');", errors },
    { code: "h.a.attrs({ href: '/help' });", errors },
    { code: "h.a.attr('href', '/help');", errors },
    { code: "h.a.attrs({ href: isListed ? '/' : '/launch' });", errors: [...errors, ...errors] },
    { code: "router.navigate('/help');", errors },
    { code: "router.navigate('/help' as const);", languageOptions, errors },
    { code: "h.a.attr('href', `/orders/${id}`);", errors },
  ],
});
