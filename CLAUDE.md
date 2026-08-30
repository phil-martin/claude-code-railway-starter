# This project

A TypeScript web app that runs locally and deploys to Railway. It was cloned
from a starter template, and the person you are working with chose how they
want to be worked with — that choice is at the bottom of this file.

## Commands

| Command | What it does |
|---|---|
| `./doctor` | Checks the environment and fixes what it can. Run this first, always. |
| `npm run dev` | Starts the app at http://localhost:5173 |
| `npm run verify` | Typecheck, lint, unit tests. **Must pass before you say you are done.** |
| `npm run test:e2e` | Browser tests against the real app |
| `npm run screenshot -- /path out.png` | Photographs a page of the running app |
| `npm run db:generate` | Creates a migration after changing `src/db/schema.ts` |
| `npm run db:seed` / `db:reset` | Populate / rebuild the local database |
| `npm run deploy` | Puts it on the internet (Railway) |
| `npm run eject-demo` | Deletes the example "notes" feature |

## Layout

```
src/
  client/      React app. Pages in pages/, shared bits in components/.
  server/      Hono API. One file per resource in routes/.
  db/          Drizzle schema, migrations, seed data.
  shared/      Types used by both sides.
scripts/
  doctor/      The environment checker (Python).
  hooks/       Claude Code hooks that enforce the rules below (Python).
tests/
  unit/        Fast tests, no browser.
  e2e/         Browser tests.
```

## How identity works — read this before touching auth

Identity always exists. `AUTH_MODE` only controls whether it is *exposed*.

- `AUTH_MODE=none` — every request resolves to one built-in account. No
  sign-in screen, no emails, and `/api/auth/*` does not exist. Right for tools
  where "who are you" is a meaningless question: calculators, dashboards,
  converters.
- `AUTH_MODE=accounts` — real sign-up, sign-in and password reset.

Route handlers call `requireActor(c)` and are **identical in both modes**.
Rows still get an `ownerId` when nobody signs in. Never write a branch on
`AUTH_MODE` in feature code; if you think you need one, you have misunderstood
this design.

Turning accounts on later is a config change, not a migration:
`./doctor --enable-accounts`.

## Rules that are not negotiable

1. **`npm run verify` must pass before you claim anything works.** A hook
   enforces this; do not try to work around it.
2. **Never edit a migration in `drizzle/` that has already run.** Change
   `src/db/schema.ts` and run `npm run db:generate`.
3. **Never put a secret in code.** Secrets live in `.env`, which is not
   committed.
4. **One dialect: Postgres.** Locally that is the embedded PGlite database.
   Do not add SQLite; SQL that works locally and fails in production is the
   one bug nobody here can debug.
5. **Do not branch on `AUTH_MODE` in feature code.** See above.
6. When you change the database schema, generate the migration in the same
   change. A schema without its migration is a broken deploy.

## Local email

With `MAIL_DRIVER=dev`, nothing is really sent. Messages are captured to
`.local/mail` and readable at http://localhost:5173/__dev/mail. Password reset
works end to end with no email account anywhere.

---

@.claude/profile.md
