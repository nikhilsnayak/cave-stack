import { tester } from '#lib/tester.ts';

import { noSkippedBatchResults } from './no-skipped-batch-results.ts';

const errors = [{ messageId: 'nameEach' }];

tester.run('no-skipped-batch-results', noSkippedBatchResults, {
  valid: [
    'function* save() { const [_updated, rows] = yield* sql.batch([a, b]); }',
    ...[
      'map(f)',
      'mapBoth(handlers)',
      'flatMap(f)',
      'andThen(f)',
      'as(rows)',
      'match(handlers)',
      'matchEffect(handlers)',
      'matchCause(handlers)',
      'matchCauseEffect(handlers)',
    ].map(
      (step) =>
        `function* load() { const [first, ...rest] = yield* sql.batch([a]).pipe(Effect.${step}); }`,
    ),
    'function* load() { const [products, stock] = yield* sql.batch([a, b]); }',
    'function* save() { yield* sql.batch([a, ...rest]); }',
    'function* load() { const results = yield* sql.batch(statements); return Array.zip(names, results); }',
    'function* save() { const rows = yield* sql.batch([a, b]).pipe(Effect.map(([updated, rows]) => rows)); return rows[0]; }',
    'const found = sql.batch([a]).pipe(Effect.map(([rows]) => rows), Effect.map(([first, ...rest]) => rest));',
    'const [first, ...rest] = items;',
    'const found = sql.batch([a, b]).pipe(Effect.map(([order]) => order));',
    'const found = other.pipe(Effect.map(([, updated]) => updated));',
  ],
  invalid: [
    {
      code: 'function* load() { const results = yield* sql.batch([a, b]); return results.slice(1); }',
      errors,
    },
    ...['map', 'flatMap', 'andThen', 'tap'].map((step) => ({
      code: `sql.batch([a, b]).pipe(Effect.${step}(([, updated]) => updated));`,
      errors,
    })),
    {
      code: 'function* load() { const [offers, ...placed] = yield* sql.batch([a, ...b]); }',
      errors,
    },
    { code: 'function* load() { const [, unpaid] = yield* sql.batch([a, b]); }', errors },
    {
      code: 'function* load() { const results = yield* sql.batch([a, b]); const [, updated] = results; }',
      errors,
    },
    { code: 'sql.batch([a, b]).pipe(Effect.map((results) => results[1]));', errors },
    {
      code: 'sql.batch([a, b]).pipe(Effect.orDie, Effect.tap(([, updated]) => log(updated)));',
      errors,
    },
    {
      code: 'function* load() { const [, unpaid] = yield* sql.batch([a, b]).pipe(Effect.orDie); }',
      errors,
    },
    {
      code: 'function* load() { const results = yield* sql.batch([a, b]); return results[1]; }',
      errors,
    },
    {
      code: 'function* load() { const results = yield* sql.batch([a, b]); return results.at(-1); }',
      errors,
    },
  ],
});
