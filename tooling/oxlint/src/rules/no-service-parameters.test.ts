import { tester } from '#lib/tester.ts';

import { noServiceParameters } from './no-service-parameters.ts';

const errors = [{ messageId: 'getService' }];
const languageOptions = { parserOptions: { lang: 'ts' } } as const;

tester.run('no-service-parameters', noServiceParameters, {
  valid: [
    {
      code: "interface Needs { readonly sql: SqlClient.SqlClient } function total(needs: Omit<Needs, 'sql'>) {}",
      languageOptions,
    },
    {
      code: 'const find = (id: OrderId) => sql`SELECT id FROM orders WHERE id = ${id}`;',
      languageOptions,
    },
    {
      code: 'function run(effect: Effect.Effect<void, never, SqlClient.SqlClient>) {}',
      languageOptions,
    },
    { code: "type Send = EmailService['Service']['send'];", languageOptions },
    { code: 'function book(service: ServiceDate) {}', languageOptions },
    {
      code: 'interface Tree { readonly children: Tree } function walk(tree: Tree) {}',
      languageOptions,
    },
  ],
  invalid: [
    ...[
      'Clock',
      'Digest',
      'FileSystem',
      'HttpClient',
      'Kdf',
      'KeyValueStore',
      'Mac',
      'Router',
      'RpcClient',
      'SecureRandom',
      'SqlClient',
      'TodoService',
    ].map((service) => ({
      code: `function read(service: ${service}) {}`,
      languageOptions,
      errors,
    })),
    ...[
      'Readonly<Needs>',
      'Partial<Needs>',
      'Required<Needs>',
      'Array<Needs>',
      'ReadonlyArray<Needs>',
      'Option.Option<Needs>',
    ].map((type) => ({
      code: `interface Needs { readonly sql: SqlClient.SqlClient } function total(needs: ${type}) {}`,
      languageOptions,
      errors,
    })),
    { code: 'function total(sql: SqlClient.SqlClient) {}', languageOptions, errors },
    {
      code: 'const total = (sql: SqlClient.SqlClient, id: OrderId) => 1;',
      languageOptions,
      errors,
    },
    {
      code: 'function send({ emails }: { readonly emails: EmailService }) {}',
      languageOptions,
      errors,
    },
    { code: "function read(transport: SessionTransport['Service']) {}", languageOptions, errors },
    { code: 'function read(client: HttpClient.HttpClient | null) {}', languageOptions, errors },
    {
      code: 'interface Needs { readonly sql: SqlClient.SqlClient } function total(needs: Needs) {}',
      languageOptions,
      errors,
    },
    {
      code: 'export type Needs = { readonly sql: SqlClient.SqlClient }; const total = ({ sql }: Needs) => sql;',
      languageOptions,
      errors,
    },
    { code: 'function total(sql: SqlClient.SqlClient = client) {}', languageOptions, errors },
    {
      code: 'class Orders { constructor(private readonly sql: SqlClient.SqlClient) {} }',
      languageOptions,
      errors,
    },
    {
      code: 'interface Base { readonly sql: SqlClient.SqlClient } interface Needs extends Base {} function total(needs: Needs) {}',
      languageOptions,
      errors,
    },
    {
      code: 'function total({ sql }: Readonly<{ sql: SqlClient.SqlClient }>) {}',
      languageOptions,
      errors,
    },
  ],
});
