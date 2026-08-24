import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { env } from '~/env'
import type { MeResponse } from '~/shared/types'
import { auth } from './auth'
import { currentActor, withIdentity } from './identity'
import { devMailRoutes } from './routes/dev-mail'
import { notesRoutes } from './routes/notes'
import type { AppEnv } from './types'

export const app = new Hono<AppEnv>()

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ error: err.message }, err.status)
  }
  console.error(err)
  return c.json({ error: 'Something went wrong on the server.' }, 500)
})

// Sign-up / sign-in / password reset. Mounted only when accounts are turned
// on, so with AUTH_MODE=none these URLs simply do not exist.
if (env.authEnabled) {
  app.on(['GET', 'POST'], '/api/auth/*', (c) => auth.handler(c.req.raw))
}

app.use('/api/*', withIdentity)

if (env.isDev) {
  app.route('/__dev', devMailRoutes)
}

export const routes = app
  .get('/api/health', (c) => c.json({ ok: true }))
  .get('/api/me', (c) =>
    c.json<MeResponse>({
      authMode: env.AUTH_MODE,
      actor: currentActor(c),
    }),
  )
  .route('/api/notes', notesRoutes)

/** Consumed by the browser to get fully typed API calls. See src/client/api.ts. */
export type AppType = typeof routes
