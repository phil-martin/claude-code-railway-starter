# How it fits together

## Request path

```
browser  →  Vite dev server (5173)  →  proxy /api  →  Hono (3000)  →  Drizzle  →  Postgres
```

In production there is no Vite: `npm run build` produces `dist/client`, and the
same Hono process serves those files and the API. One service, one log stream,
one thing to deploy.

## Identity

`src/server/identity.ts` is the only place that knows whether accounts are on.

```
withIdentity middleware
  AUTH_MODE=none      → c.set('actor', <the one ambient account>)
  AUTH_MODE=accounts  → c.set('actor', session?.user ?? null)

requireActor(c)
  actor present → return it
  actor null    → 401 (only reachable when accounts are on)
```

Route handlers call `requireActor(c)` and never look at `AUTH_MODE`. That is
what makes the two modes the same code.

The ambient account is an ordinary row in `user` with the fixed id
`ambient-actor`, created at boot by `ensureAmbientUser`. Because it is ordinary,
foreign keys, joins and ownership filters all behave normally.

## Database

| | Local | Production |
|---|---|---|
| Engine | PGlite (Postgres in WebAssembly) | Railway Postgres |
| Location | `.local/db` | `DATABASE_URL` |
| Driver | `drizzle-orm/pglite` | `drizzle-orm/node-postgres` |

`src/db/index.ts` picks the driver from whether `DATABASE_URL` is set, and
exposes one `db` with the same query surface either way.

PGlite runs *inside* the process, so only one process can hold it open. That is
why `src/db/status.ts` asks a running app over `/api/health` first and only
opens the database directly when nothing is running.

Tests use `PGLITE_PATH=memory://`, so every test file gets a private, empty
database with no cleanup.

## Email

`src/server/mail.ts` has three drivers behind one interface. In development,
messages are written to `.local/mail` and rendered at `/__dev/mail`. That is
what makes password reset testable with no email account, no API key and no
domain — including in the automated tests, which read the captured file.

## What enforces the rules

`.claude/settings.json` registers five hooks in `scripts/hooks/`:

| Event | Hook | Effect |
|---|---|---|
| `SessionStart` | `session_start.py` | Injects the doctor's verdict, the chosen profile and the auth mode |
| `PreToolUse` (edits) | `guard_edit.py` | Refuses edits to applied migrations, the doctor, the hooks, `.env`, the lockfile |
| `PreToolUse` (Bash) | `guard_bash.py` | Refuses force-push, `reset --hard`, `drizzle-kit push`, `railway down` |
| `PostToolUse` (edits) | `after_edit.py` | Formats the file, typechecks the project (~1s), hands back errors |
| `Stop` | `verify_gate.py` | Refuses to end a turn while `npm run verify` fails |

Each denial explains the correct alternative, because a refusal an agent cannot
act on just becomes a retry loop.

## The demo feature

Everything belonging to the example "notes" feature is either a whole file or a
block between `demo:start` and `demo:end` markers. `npm run eject-demo` removes
both, tidies the imports left behind, and leaves an app that typechecks, lints
and passes its tests.

## Layout

```
src/
  client/        React. pages/ are screens, components/ are shared pieces.
    router.tsx   The entire router. Forty lines.
    api.ts       Typed calls to our own API.
  server/
    identity.ts  Who is asking. The heart of the auth design.
    auth.ts      better-auth setup, used only when accounts are on.
    mail.ts      Email drivers.
    routes/      One file per resource.
  db/
    schema.ts    Tables. Identity tables are dictated by better-auth.
    claim.ts     Hands ambient-owned data to a real account.
  shared/        Types both sides use.
scripts/
  doctor/        Environment checks and fixes.
  hooks/         The rules above.
  deploy.sh      Railway.
```
