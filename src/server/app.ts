import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { MigrationStatus } from '~/db/status'
import { env } from '~/env'
import type { MeResponse } from '~/shared/types'
import { auth } from './auth'
import { currentActor, withIdentity } from './identity'
import { accountRoutes } from './routes/account'
import { devMailRoutes } from './routes/dev-mail'
/* demo:start */
import { notesRoutes } from './routes/notes'
/* demo:end */
import type { AppEnv } from './types'

/**
 * Filled in at boot by src/server/index.ts and reported by /api/health, so the
 * doctor can ask a running app about its database instead of opening it (the
 * embedded database allows one process at a time).
 */
export const health: { migrations?: MigrationStatus } = {}

const api = new Hono<AppEnv>()

// Every API request knows who is asking, in both modes.
api.use('*', withIdentity)

export const apiRoutes = api
  .get('/health', (c) =>
    c.json({
      ok: true,
      authMode: env.AUTH_MODE,
      dbKind: env.dbKind,
      migrations: health.migrations ?? null,
    }),
  )
  .get('/me', (c) =>
    c.json<MeResponse>({
      authMode: env.AUTH_MODE,
      actor: currentActor(c),
    }),
  )
  .route('/account', accountRoutes)
  /* demo:start */
  .route('/notes', notesRoutes)
/* demo:end */

/** Gives the browser fully typed API calls. See src/client/api.ts. */
export type ApiType = typeof apiRoutes

export const app = new Hono<AppEnv>()

app.onError((err, c) => {
  if (err instanceof HTTPException) return c.json({ error: err.message }, err.status)
  console.error(err)
  return c.json({ error: 'Something went wrong on the server.' }, 500)
})

// Sign-up / sign-in / password reset. Registered only when accounts are on, so
// with AUTH_MODE=none these URLs genuinely do not exist.
if (env.authEnabled) {
  app.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw))
}

app.route('/api', apiRoutes)

if (env.isDev) {
  app.route('/__dev', devMailRoutes)
}
