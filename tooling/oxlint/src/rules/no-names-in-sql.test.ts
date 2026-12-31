import { tester } from '#lib/tester.ts';

import { noNamesInSql } from './no-names-in-sql.ts';

const errors = [{ messageId: 'passName' }];
const languageOptions = { parserOptions: { lang: 'ts' } } as const;

tester.run('no-names-in-sql', noNamesInSql, {
  valid: [
    "sql`SELECT id FROM orders WHERE zone = 'UTC'`",
    "sql`SELECT id FROM orders WHERE state ->> '_tag' = ${OrderState.cases.Held._tag}`",
    'sql`SELECT id FROM orders WHERE ${sql.in("state ->> \'_tag\'", closedStates)}`',
    "sql`SELECT json_object('productId', product_id) FROM stock`",
    "sql.update({ state: OrderStateName.make('Held'), note: 'left at the door' })",
    'sql.unsafe(statement)',
    "html`<p title='Held'></p>`",
  ],
  invalid: [
    { code: "sql`SELECT id FROM orders WHERE plan = 'PlanB'`", errors },
    { code: "sql`SELECT id FROM orders WHERE failure = 'HTTPError'`", errors },
    { code: "sql`SELECT id FROM orders WHERE state ->> '_tag' = 'Held'`", errors },
    {
      code: "sql`UPDATE orders SET state = json_object('_tag', 'ToPack', 'readyAt', ${now})`",
      errors,
    },
    {
      code: "sql`WHERE state ->> '_tag' NOT IN ('Cancelled', 'Expired') AND id = ${id}`",
      errors: [...errors, ...errors],
    },
    { code: "sql.update({ ...row, state: 'Held' })", errors },
    { code: "sql.insert({ id, state: 'Held' })", errors },
    { code: "sql.update({ state: isPaid ? 'Paid' : 'Held' })", errors: [...errors, ...errors] },
    { code: "sql.update({ state: state ?? 'Held' })", errors },
    { code: "sql`WHERE state = ${'Held'}`", errors },
    { code: "sql`WHERE state = ${isPaid ? 'Paid' : 'Held'}`", errors: [...errors, ...errors] },
    { code: "sql.update({ state: 'Held' as const })", languageOptions, errors },
    { code: "sql.in('state', ['Held', 'Expired'])", errors: [...errors, ...errors] },
    { code: `sql.unsafe("SELECT id FROM orders WHERE state = 'Held'")`, errors },
  ],
});
