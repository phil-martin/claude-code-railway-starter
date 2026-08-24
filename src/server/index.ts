import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { db } from '~/db'
import { ensureAmbientUser } from '~/db/ambient'
import { runMigrations } from '~/db/migrate'
import { migrationStatus } from '~/db/status'
import { env } from '~/env'
import { app, health } from './app'

// Bring the schema up to date before accepting a single request. In
// development this removes an entire category of confusing failure: the
// database is never behind the code.
await runMigrations()
await ensureAmbientUser(db)
health.migrations = await migrationStatus(db)

if (env.isProd) {
  // One process serves both the built browser app and the API.
  app.use('/assets/*', serveStatic({ root: './dist/client' }))
  app.use('/*', serveStatic({ root: './dist/client' }))
  app.notFound((c) => serveStatic({ path: './dist/client/index.html' })(c, async () => {}) as never)
}

serve({ fetch: app.fetch, port: env.PORT }, ({ port }) => {
  const where = env.isProd ? `port ${port}` : `${env.APP_URL} (API on port ${port})`
  console.log(
    `Ready on ${where} — accounts ${env.authEnabled ? 'on' : 'off'}, database ${env.dbKind}`,
  )
})
