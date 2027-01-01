# Contribution guide

Start with the [development guide](./development.md).

## Code organization

- Keep each feature and its tests together.
- Pass dependencies into factory functions. Wire them in the
  [server context](../src/http/context.ts).
- Update [shared contracts](../src/contracts) alongside their callers.
- Include the migration with a change to the [schema](../src/http/db/schema.ts).

## Pull requests

Use a focused branch such as `feat/plate-calculator`. Write conventional
commit messages and a matching PR title, such as `feat: add a plate calculator`.

Run `bun run check` and include relevant test results in the PR description.
