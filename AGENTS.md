# Project Instructions

## Commit Rules

- Never add `Co-Authored-By:` to commit messages
- Always use concise conventional commits
- Keep code, docs, and explanations short and direct

## Project Overview

Gains is a training log for strength athletes. A Bun server keeps the data in
SQLite and a Vue app, installable as a PWA, shows it.

## Commands

```bash
bun install --frozen-lockfile
bun run dev
bun run check
bun test
bun run test:coverage
bun run test:browser
bun run build
bun run db:generate
make up
make down
```

`bun run check` runs types, lint, formatting and tests. Browser tests need
`bun run playwright install --only-shell chromium` once.

## Architecture

- `src/http/`: Bun + Hono server. [Context](src/http/context.ts) connects
  [routes](src/http/routes) to services and database queries.
- `src/http/db/`: Drizzle schema and SQL migrations.
- `src/contracts/`: shared request contracts validated with Zod.
- `src/web/`: Vue app. [Routes](src/web/router.ts) connect pages.

## Naming Conventions

### Functions

| Pattern             | When                                                | Example                               |
| ------------------- | --------------------------------------------------- | ------------------------------------- |
| `verbNoun()`        | Has side effects or can fail                        | `removeSession()`, `uploadVideo()`    |
| `noun()`            | Pure derivation — just computes a value from inputs | `oneRepMax(set)`, `errorMessage(err)` |
| `is/has/can/should` | Boolean predicate                                   | `isAvailable()`                       |
| `createX()`         | Factory function                                    | `createContext()`, `createApp()`      |

### Variables

Always nouns. Never `get`/`build` prefix.

## Coding Rules

- Prefer `export function` declarations
- Avoid classes; use factory functions (`createX`)
- Database changes need a migration
- No default exports
- Import with explicit `.ts` extensions; the project uses `allowImportingTsExtensions`
- Keep business logic in services; keep HTTP-specific logic in routes
- Pass dependencies into factory functions and wire them in the server
  context
- Update [shared contracts](src/contracts) alongside their callers

## Testing

Tests use Bun's test runner. Test files sit alongside the feature they
cover (`*.test.ts`); browser tests use `*.browser.test.ts` and run only with
`bun run test:browser` (excluded from `bun test` in `bunfig.toml`).

## Dependencies and CI

Bun 1.5.0 with exact versions (`bunfig.toml`). `vite-plus` provides lint
and formatting. Renovate proposes dependency updates.

## Configuration

See [.env.example](.env.example).
