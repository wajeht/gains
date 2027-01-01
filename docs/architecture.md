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

## Training

```text
blocks --> sessions --> logs --> sets, tags, videos
              |           |
              |           +--> exercises --> categories
              +--> check_ins, comments
```

A log is one exercise within a session. Logs start private, so others only see
what the user shares. Unfinished sessions and check-ins are never shared.

The server passes a video on to YouTube while the browser is still sending it.
Nothing is written to disk, and Gains only keeps the ID.

## People

The feed, profiles and comments only cover finished sessions with at least one
shared exercise. Emails and birth dates are only visible to their owner and to
admins. Gains emails people on their birthday, and the admin when someone
deletes their account and says why.

Deleting is final. An account takes everything it owns with it.

## Where the code lives

| Area | Start here                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------ |
| API  | [Server context](../src/http/context.ts) connects [routes](../src/http/routes) to services and the database. |
| Data | [Contracts](../src/contracts) validate requests. [Drizzle](../src/http/db/schema.ts) defines the tables.     |
| App  | [Vue routes](../src/web/router.ts) connect the pages.                                                        |
