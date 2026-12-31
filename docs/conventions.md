# Conventions

Rules the compiler and linter can't check. When this file and the code disagree, fix one of them in
the same change.

## Linting

- Turn a rule off where it doesn't apply, with the rule and the reason:
  `// oxlint-disable-next-line <rule> -- <reason>`, or `/* oxlint-disable <rule> -- <reason> */` at
  the top of the file for a rule that reports on the whole file. Turn it off in
  `tooling/oxlint/src/preset.ts`, with its reason, only when it's wrong for a whole folder or the
  whole project.
- A convention that can be checked from syntax becomes a rule in `tooling/oxlint`, with a test,
  instead of a line here.
- Fix what a rule found, not its message. A rule that wants fewer parameters is asking why the
  function needs them.
- A new rule is adopted in one sweep only when the fix changes nothing that runs.
- `no-service-parameters` knows a service by its name or by `['Service']`, and a named type only when
  it's declared in the same file. Passing one in another way is just as wrong.

## Where patterns come from

- Start from Effect's docs and source, then this repository's Todo example. Other code in this
  repository is not proof that a pattern is right.
- The owner approves the first example of a new pattern before anything repeats it.
- A review asks about design apart from behaviour: where do the dependencies come from, which rule is
  written twice, why does this file exist, and what does this test hide?

## Where code goes

Web, backend, client-runtime and contracts share this layout. Infra keeps a flat `src/`, and
`tooling/oxlint` keeps its rules in `src/rules/` and their helpers in `src/lib/`.

| Path                    | Holds                                                      |
| ----------------------- | ---------------------------------------------------------- |
| `src/modules/<domain>/` | All of the package's code for one domain, pages included   |
| `src/lib/`              | Code that would fit unchanged in an app with other domains |
| `src/` (directly)       | Wiring: entry points and the files that connect modules    |

- The wiring files are `main.ts`, `app.ts` and `routes.ts` in web, `app-layer.ts` (and
  `backend.ts` beside `src/`) in backend, `app-rpc-client.ts` and `app-rpc-test-client.ts` in
  client-runtime, and `app-rpcs.ts` in contracts. Only wiring files combine several modules.
- A module imports another module only when its domain depends on it.
- A domain uses the same name in every package: `todo` for its folder, `Todo` in code.
- A rule that the backend enforces and the client repeats lives in contracts, in the domain's
  `schemas.ts`, so both sides use one definition.
- Split a file when it has two jobs, never to make it shorter. A file with one job that passes the
  line limit turns `eslint/max-lines` off, with the reason.
- Name a file after its job or its main export. `todo-rows.ts` and `todo-utils.ts` say neither what
  the code does nor what it exports.

## Dependencies

- `package.json` `imports` maps only folders that other folders of the same package import.

## Cloudflare

- An adapter that wraps a Cloudflare binding is `src/lib/<area>/cloudflare-<thing>.ts`.
- Migrations live in `apps/backend/src/lib/db/migrations/`. Edit a migration in place while the
  project is unreleased; add a new one after the first deploy.
- `patches/@alchemy.run__cloudflare-runtime@2.0.0-beta.88.patch` lets tests call D1's `batch()`
  through `local-d1.ts`. It backports the fix for
  [#4181](https://github.com/alchemy-run/alchemy/issues/4181) and edits only `dist/`, the code that
  runs. Remove it when upgrading to a release with the fix.

## Stored data

`todo-service.ts` is the example for this section.

- An operation reads its facts, decides, then writes. The decision is a plain function in
  `<domain>-decision.ts` that takes the facts, the request and the current time, and returns a
  `Result`. It reads no clock and no database.
- `SqlBatch.read` reads several things at once. It keeps each name, row schema and query together.
- The facts can change before the write. A constraint or a trigger refuses the write then, and
  `retryOnConflict` makes the operation read and decide again, so the answer names the real reason.
- A rule is written once, in TypeScript. SQL repeats it only as the constraint that guards it.
- D1 has no interactive transactions, so `withTransaction` fails. Writes that belong together go in
  one `batch()`, with plain values that were already decided. No statement depends on what an earlier
  one in the batch left behind.
- The operation that owns a rule owns its whole write and every table in it. Anything else asks that
  module's service. SQL is never shared as fragments for other queries to embed.

## Layers

- A unit provides its own domain layers where it is defined. A unit is a component with Commands or
  Queries, an RPC handlers layer, or an RPC middleware layer.
- Wiring provides only layers that know no domain, such as the host, router, HTTP client, RPC
  transport, serialization, database, randomness, logging and telemetry.
- A service class exposes its layers as statics.
- A domain's reads and operations live in its own service. Split a part into a second service only
  when another service or a scheduled task uses that part without the rest. Holding the first
  service's queries, or being a single operation, is not a reason by itself.
- A test provides layers with `@effect/vitest`'s `layer(...)`. A test that needs a fresh layer per
  test passes `{ buildPerTest: true }`.

## Components and Commands

- A component's logic is `<component>-logic.ts` in client-runtime and its view is `<component>.ts`
  in web. A component exports only its provided form.
- Markup is written inline or is a component. Markup used by two components is a component. A
  component defined whole in web with `Html.component({ … })` may use a module-level `Def.fragment`
  for a part of its view. No other function takes `h`, except the `view` and `slots` callbacks that
  Effect calls.
- Update steps that several messages share use `Def.update` and `$.combine`.
- Logic never compares text that people read. It compares the fact, such as a status, and the text is
  derived from that fact.
- The visible states of a component in `modules/` are the `Case`s in `<component>.cases.ts` beside its
  view. A child's states belong to the child's cases. A component that makes requests gets a fake `AppRpcClient`.
  `pnpm dev` shows each case at `/__workbench/<Component>/<key>`.
- `app.ts` loads every page except the landing and not-found pages with `Component.lazy`. Only a lazy
  page's tests and cases import it as well, or it moves back into the first download.
- A Command is defined in the logic file of the component that runs it, or in `<subject>-commands.ts`
  when several components run it.
- A Query lives in the domain's `queries.ts`, because several components read it.
- A Query or Command that calls an RPC is a `UiRpc` service.
- `app-rpc-client.ts` times out every request. An RPC that needs longer than the default is annotated
  `RequestTimeout` in its contract, with a limit longer than the server's own limits behind it.
- An RPC that is safe to repeat (not a create) is annotated `Idempotent` in its contract, and
  `app-rpc-client.ts` retries it. A repeated delete succeeds.
- A page holds `Router.blocked` while it or a child saves, because leaving would cancel the save. It
  follows the blocked navigation when the last save succeeds, and stays when one fails. Only the page
  blocks: the Router reports a navigation to the newest block alone.
- A Command result that `update` ignores maps to `Component.noop`, not to a message.
- Show that a Command is running with `h.isRunning`. Add a phase such as `Submitting` to the Model
  only when `update` must refuse a second run or a Subscription depends on it, and clear it in
  `restore`.
- A view keeps a Query's last value on screen while it reloads or fails.
- A host Command (clipboard, storage) is declared in the logic file of the component that runs it
  and implemented in a web file named after it, which that component provides.
- A service that holds app-wide state is provided by `app.ts`.

## Effect code

- Each way a request can fail is its own tagged error. An operation never answers with one as its
  leftover case.
- A value that may be missing is an `Option` named `maybe<Thing>`. A view turns it into `null` as
  its last step.
- A list of names is declared once (`Schema.Literals`, a union's variants). Every other copy is
  derived from it or type-checked against it. Migrations are the exception: SQL can't import the
  schema, so a migration's `CHECK` repeats it.
- A stored shape is a schema, and its type is derived from it.
- Transform a value that has `.pipe` with `value.pipe(...)`, also for a single step.
- Change fields of a struct with `$.evolve` in `update` and `UiStruct.evolve` elsewhere, not with a
  spread.

## Tests

- Test each behaviour once, at the cheapest level that shows it: logic in a Story, markup in a
  Scene, a flow across components in `app.test.ts`.
- A Scene renders child components as leaves, so a parent's test checks only its own markup.
- Client test data lives in client-runtime's `modules/<domain>/fixtures.ts`, shared by logic and
  view tests.
- Backend test files share one database program, with a database in it for each worker. Building
  `LocalD1Layer` empties every table. A test that adds a trigger or changes a table undoes it.

## Naming

| Thing                 | Pattern                                 | Example                             |
| --------------------- | --------------------------------------- | ----------------------------------- |
| The whole domain      | `<Domain>`                              | `Todo`, `TodoRpcs`, `AppRoute.Todo` |
| A part of the domain  | `<Domain><Part>`                        | `TodoTitle`, `TodoStatus`           |
| Message from the view | `<PastVerb><Control>`                   | `UpdatedTitle`, `ClickedDelete`     |
| Message from a child  | `<ChildEvent><ChildName>`               | `RequestedDeleteTodoItem`           |
| Command result        | `Succeeded<Command>`, `Failed<Command>` | `FailedCreateTodo`                  |
| Request to the parent | `Requested<Change>`                     | `RequestedDelete`                   |
| Report to the parent  | `<PastVerb><Fact>`                      | `StartedSave`, `FailedSave`         |
| Model phase           | The component's state, not the domain's | `Idle`, `Submitting`, `Failed`      |
| RPC                   | `<Domain>.<Verb>`                       | `'Todo.SetStatus'`                  |
