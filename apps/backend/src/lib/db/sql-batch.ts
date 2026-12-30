import { Array, Context, Effect, Layer, Record, Schema } from 'effect';
import { SqlClient, type SqlError, type Statement } from 'effect/sql';

type RowSchemas = Readonly<Record<string, Schema.ConstraintDecoder<unknown>>>;

type Rows<Schemas extends RowSchemas> = {
  readonly [Name in keyof Schemas]: ReadonlyArray<Schemas[Name]['Type']>;
};

type Reads<Schemas extends RowSchemas> = {
  readonly [Name in keyof Schemas]: {
    readonly row: Schemas[Name];
    readonly query: Statement.Statement<unknown>;
  };
};

export class SqlBatch extends Context.Service<SqlBatch>()(
  '@cave-stack/backend/lib/db/sql-batch/SqlBatch',
  {
    make: Effect.gen(function* () {
      const sql = yield* SqlClient.SqlClient;

      const read = Effect.fnUntraced(function* <Schemas extends RowSchemas>(
        reads: Reads<Schemas>,
      ): Effect.fn.Return<Rows<Schemas>, SqlError.SqlError | Schema.SchemaError> {
        const named = Record.toEntries(reads);
        const results = yield* sql.batch(Array.map(named, ([, { query }]) => query));
        const decoded = yield* Effect.forEach(
          Array.zip(named, results),
          Effect.fnUntraced(function* ([[name, { row }], result]) {
            const rows = yield* Schema.decodeEffect(Schema.Array(row))(result);

            return [name, rows] as const;
          }),
          { concurrency: 1 },
        );

        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- TypeScript can't follow each name to its own row type through the entries.
        return Record.fromEntries(decoded) as Rows<Schemas>;
      });

      return { read };
    }),
  },
) {
  static readonly layer = Layer.effect(this, this.make);
}
