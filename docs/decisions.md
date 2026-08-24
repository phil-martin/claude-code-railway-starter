# Decisions

A running record of technical choices, so nobody has to reverse-engineer them
later. Claude appends to this when it decides something on your behalf.

Format: what was chosen, what it rules out, and why.

---

## Postgres everywhere, including on your laptop

**Chosen:** Drizzle against Postgres. Locally that is PGlite — real Postgres
compiled to WebAssembly, running inside the app process, storing files in
`.local/db`.

**Rules out:** SQLite for local development, and any need for Docker.

**Why:** SQLite locally with Postgres in production means SQL that passes every
check on your machine and fails only after deploy — `jsonb`, `uuid`, timezone
handling, `ilike`, arrays and enums all diverge. For someone who cannot debug a
production-only failure, that is the most dangerous class of bug available.
PGlite removes the divergence without requiring anything to be installed.

## Identity always exists; `AUTH_MODE` only controls exposure

**Chosen:** every request resolves to an actor. With `AUTH_MODE=none` that is
one seeded ambient account and no sign-in surface is mounted.

**Rules out:** stripping auth code out of the repo; branching on `AUTH_MODE`
inside feature code.

**Why:** the alternative — deleting auth and adding it back later — makes
"add logins" a migration with an ownership backfill nobody remembers to do.
Keeping `ownerId` populated from day one makes it a config change.
`src/db/claim.ts` handles the one remaining step.

## Vite + React SPA rather than a full-stack React framework

**Chosen:** Vite, React 19, a small in-repo router, Hono for the API. One
process serves both in production.

**Rules out:** Next.js, TanStack Start, React Router's framework mode.

**Why:** the failure mode that matters here is an agent writing confident code
from the wrong framework generation. Next.js has three incompatible generations
in circulation and server/client boundary errors that a non-programmer cannot
read. A plain SPA plus a JSON API has a much smaller surface to get wrong.

## Hono RPC instead of a schema or code generation

**Chosen:** `hc<ApiType>` — the browser's call types come from the server route
definitions directly.

**Rules out:** OpenAPI generation, tRPC, hand-written client types.

**Why:** no generation step to forget. Change a route, and every caller that no
longer matches fails `npm run typecheck` immediately.

## Migrations run when the server boots

**Chosen:** `runMigrations()` in `src/server/index.ts` before the first request.

**Rules out:** a Railway pre-deploy command.

**Why:** the database is never behind the code, locally or in production, and
there is one less platform-specific feature to configure. With more than one
replica this would need revisiting — see `numReplicas` in `railway.json`.

## The verify gate is a hook, not a rule in a prompt

**Chosen:** a `Stop` hook runs `npm run verify` and refuses to let a turn end
while it fails.

**Rules out:** relying on instructions alone.

**Why:** the person may have no way to check the work themselves. A rule in a
file can be forgotten over a long session; a hook cannot. It skips re-verifying
an unchanged tree, and stands aside after two consecutive failures so it can
never trap a session.
