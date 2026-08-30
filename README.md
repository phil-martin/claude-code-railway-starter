# TypeScript starter, built to be worked on by Claude Code

Clone it, run one command, and start describing what you want. Everything
below that line is already decided, wired up and tested.

```bash
git clone <this repo> my-app
cd my-app
./doctor
npm run dev
```

`./doctor` checks your machine, installs and configures what is missing, and
asks one question: **how much programming experience do you have?**

That answer is not cosmetic. It changes what Claude is allowed to ask you.

| You said | What Claude does |
|---|---|
| **I have never written code** | Decides everything technical, never mentions it, shows you screenshots instead of code, and never puts an error message in front of you. You talk about what the app should do; nothing else. |
| **A little** | Still makes the technical calls, but tells you what changed and why, briefly, one idea at a time. |
| **I'm a software engineer** | Proposes options, surfaces trade-offs, asks before choosing. No hand-holding. |

Change your mind later with `./doctor --reconfigure`.

## What's in the box

- A working app you can look at immediately, with an example feature you can
  delete in one command (`npm run eject-demo`).
- **Sign-in that can be switched off** without removing it — see below.
- Password reset that works on your laptop with no email account anywhere.
- A real database, the same one locally as in production.
- Browser tests, unit tests, and a hook that will not let Claude tell you
  something works until they pass.
- One command to put it on the internet.

## Sign-in is a switch, not a feature you bolt on later

Some apps have no business asking who you are. A room-volume calculator, a
weather dashboard, a currency converter — a login screen would be nonsense.

So identity is always there, and `AUTH_MODE` only decides whether anyone is
*asked* about it:

- **`AUTH_MODE=none`** — no sign-in screen, no emails, everyone shares one
  built-in account. Every saved row still has an owner.
- **`AUTH_MODE=accounts`** — real sign-up, sign-in, password reset.

The code that reads and writes your data is **identical** in both modes. Turning
sign-in on later is a setting, not a rewrite:

```bash
./doctor --enable-accounts
npx tsx src/db/claim.ts you@example.com   # existing data becomes yours
```

## Putting it online

```bash
npm run deploy
```

Uses [Railway](https://railway.com). The first run walks you through connecting
an account and creating a database; later runs just ship. You will need to sign
up to Railway, which has a free tier.

## Everyday commands

| | |
|---|---|
| `./doctor` | Fix my machine |
| `npm run dev` | Run the app at http://localhost:5173 |
| `npm run verify` | Typecheck, lint, tests |
| `npm run test:e2e` | Browser tests |
| `npm run db:reset` | Throw the local database away and start over |
| `npm run deploy` | Publish it |
| `npm run eject-demo` | Delete the example feature |

## For engineers: what it's made of

| | | Why |
|---|---|---|
| **Vite + React 19** | SPA, no framework router | Fewest version-specific conventions for an agent to get wrong |
| **Hono** | API, typed RPC client | Client call types derive from the routes; a bad refactor fails typecheck, not production |
| **Drizzle + Postgres** | PGlite locally, Railway Postgres in prod | One dialect everywhere; no SQLite drift that only shows up after deploy |
| **Better Auth** | email/password, sessions | Library not a service, so "off" is genuinely off |
| **Biome** | lint + format | One tool, one config |
| **Vitest + Playwright** | tests | e2e drives the real app |
| **TypeScript 7** | strict | ~1s full typecheck, so it runs on every edit |

There is no monorepo, no code generation step and no routing library. A
forty-line router lives in `src/client/router.tsx` where you can read all of it.

See `docs/architecture.md` for how the pieces fit, `docs/decisions.md` for why
each was chosen, and `docs/ci/` for a GitHub Actions workflow you can drop in.
