<h1>
  <img src="apps/web/public/favicon.png" width="17%" alt="" />
  <img src=".github/assets/cave-stack.png" width="80%" alt="CAVE Stack" />
</h1>

A TypeScript starter built with Cloudflare, Alchemy, Vite+, and Effect.

[Use this template](https://github.com/nikhilsnayak/cave-stack/generate) · [Local setup](#local-setup) · [Deployment](#deployment)

## The stack

| Tool                                      | Used for                                                                         |
| ----------------------------------------- | -------------------------------------------------------------------------------- |
| [Cloudflare](https://www.cloudflare.com/) | Workers for hosting, D1 for storage                                              |
| [Alchemy](https://alchemy.run/)           | Local development and deployment from [alchemy.run.ts](alchemy.run.ts)           |
| [Vite+](https://viteplus.dev/)            | Formatting, linting, tests, and builds                                           |
| [Effect](https://effect.website/)         | [Effect UI](https://ui.effect.website/) for the frontend, Effect RPC for the API |
| [Drizzle](https://orm.drizzle.team/)      | Database schema, migrations, and queries                                         |

The Todo example shows how the [web app](apps/web) and [backend](apps/backend) use the same [API contracts](packages/contracts). The RPC client, queries, commands, and component logic live in [client-runtime](packages/client-runtime), so the web app only adds its views.

## Local setup

Create a repository from the template and clone it. Use the Node.js version in [.node-version](.node-version) and the pnpm version in [package.json](package.json).

```sh
pnpm install
pnpm vendor:sync all
pnpm dev
```

Run the initial sync from a clean checkout. It commits the pinned Effect and Effect UI sources under `vendor/` for reference. On later runs, just use `pnpm dev`.

Open [localhost:5173](http://localhost:5173). The backend listens on port `1337`.

## Deployment

Run `pnpm run ready` to check formatting and types, lint the code, run tests, and build the app. Before your first deployment, connect your Cloudflare account to the default Alchemy profile.

```sh
pnpm exec alchemy profile
pnpm deploy
```

Set `WEB_ORIGIN` to your web app's origin (for example `https://app.example.com`) when deploying, so browsers on other origins can't call the API. Without it, the backend allows browser requests from any origin.
