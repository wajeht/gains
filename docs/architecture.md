# How Gains works

```text
Vue app (PWA) <------> Bun + Hono API <------> SQLite
                             |
                             +--> Google: sign-in and YouTube uploads
```

## Signing in

People sign in with Google, which only tells Gains their name, email and
picture. The server keeps a hash of a random token in `logins` and the browser
keeps the token in a cookie for 30 days. Signing out deletes both.

Connecting YouTube is a separate step that asks for permission to upload. Google
then hands out a refresh token once. Gains encrypts it with the server key in
`<DATABASE_FILE>.key`.

Scripts use an API key instead: `Authorization: Bearer gains_…`. A key can do what
its owner can, apart from managing keys and the account.

`ADMIN_EMAIL` becomes an admin on their next sign-in.

## Where the code lives

| Area | Start here                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------ |
| API  | [Server context](../src/http/context.ts) connects [routes](../src/http/routes) to services and the database. |
| Data | [Contracts](../src/contracts) validate requests. [Drizzle](../src/http/db/schema.ts) defines the tables.     |
| App  | [Vue routes](../src/web/router.ts) connect the pages.                                                        |
