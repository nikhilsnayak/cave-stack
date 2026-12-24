<h1>
  <img src="apps/web/public/favicon.png" width="17%" alt="" />
  <img src=".github/assets/cave-stack.png" width="80%" alt="CAVE Stack" />
</h1>

A TypeScript starter built with Cloudflare, Alchemy, Vite+, and Effect.

[Use this template](https://github.com/nikhilsnayak/cave-stack/generate) · [Local setup](#local-setup) · [Deployment](#deployment)

## The stack

| Tool                                      | Used for                                                                                            |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [Cloudflare](https://www.cloudflare.com/) | Workers for hosting, D1 for storage                                                                 |
| [Alchemy](https://alchemy.run/)           | Local development and deployment from [alchemy.run.ts](alchemy.run.ts)                              |
| [Vite+](https://viteplus.dev/)            | Formatting, linting, tests, and builds                                                              |
| [Effect](https://effect.website/)         | [Effect UI](https://ui.effect.website/) for the frontend, Effect RPC for the API, Effect SQL for D1 |

The Todo example shows how the [web app](apps/web) and [backend](apps/backend) use the same [API contracts](packages/contracts). The RPC client, queries, commands, and component logic live in [client-runtime](packages/client-runtime), so the web app only adds its views.

## Local setup

Create a repository from the template and clone it. Use the Node.js version in [.node-version](.node-version) and the pnpm version in [package.json](package.json).

```sh
pnpm install
pnpm vendor:sync all
pnpm dev
```

Run the initial sync from a clean checkout. It commits the pinned Effect sources under `vendor/` for reference. On later runs, just use `pnpm dev`.

Open [localhost:5173](http://localhost:5173). Vite serves the app with hot reload, and the web app's Worker forwards requests to `/rpc` to the backend Worker.

- [localhost:5173/\_\_workbench/](http://localhost:5173/__workbench/) shows every state in the `*.cases.ts` files, such as a failed load, using fake data.
- [.mcp.json](.mcp.json) connects coding agents to Effect UI's DevTools, so they can read the app's state and send it messages while `pnpm dev` runs.

## Deployment

Run `pnpm run ready` to check formatting and types, lint the code, and run tests. Alchemy builds the app in `pnpm dev` and `pnpm deploy`. Before your first deployment, connect your Cloudflare account to the default Alchemy profile.

```sh
pnpm exec alchemy profile
pnpm deploy
```

The backend deploys as a private Worker. The web app's Worker forwards `/rpc` to it through a service binding, so the browser calls the API on the app's own origin and needs no CORS setup. Logs are pretty in `pnpm dev` and JSON when deployed.
