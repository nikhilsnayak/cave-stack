import { tester } from '#lib/tester.ts';

import { noSelectStar } from './no-select-star.ts';

const errors = [{ messageId: 'nameColumns' }];

tester.run('no-select-star', noSelectStar, {
  valid: [
    'sql`SELECT id, title FROM orders`',
    'sql`SELECT count(*) FROM orders`',
    'sql`SELECT id, price * 2 FROM products`',
    'html`SELECT * FROM orders`',
  ],
  invalid: [
    { code: 'sql`SELECT * FROM orders WHERE id = ${id}`', errors },
    { code: 'sql`SELECT o.* FROM orders o`', errors },
    { code: 'sql`SELECT DISTINCT * FROM orders`', errors },
    { code: 'sql`SELECT id, * FROM orders`', errors },
    { code: 'sql`SELECT o.id, "o".* FROM orders o`', errors },
    { code: 'sql`INSERT INTO orders ${sql.insert(row)} RETURNING *`', errors },
    { code: 'sql`SELECT ${table}.* FROM orders`', errors },
    { code: "sql.unsafe('SELECT * FROM orders')", errors },
  ],
});
