# Development guide

## Run locally

Open [localhost](http://localhost) after starting the app.

- **Docker** — `make up` to start, `make check` to test, `make down` to stop.
- **[Bun](../.bun-version)** — `bun install --frozen-lockfile` then `bun run dev`.

## Check your changes

| Command                | What it does                                                                |
| ---------------------- | --------------------------------------------------------------------------- |
| `bun run check`        | Check types, lint, formatting and unit and integration tests.               |
| `bun run db:generate`  | Generate a migration after changing the [schema](../src/http/db/schema.ts). |
| `bun run test:browser` | Build the app and run Playwright against it.                                |

Before the first browser run, install Chromium with
`bun run playwright install --only-shell chromium`.
