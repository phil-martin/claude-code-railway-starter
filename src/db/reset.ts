import { rmSync } from 'node:fs'
import { sql } from 'drizzle-orm'
import { env } from '~/env'

/**
 * Throws the database away and rebuilds it from migrations plus seed data.
 * This destroys data, so it refuses to run against production.
 */
if (env.isProd) {
  throw new Error('Refusing to reset the database in production.')
}

if (env.dbKind === 'pglite') {
  // Nothing is connected yet, so the files can simply go.
  rmSync(env.pgliteDir, { recursive: true, force: true })
}

const { closeDb, db } = await import('./index')

if (env.dbKind === 'postgres') {
  await db.execute(sql`drop schema public cascade; create schema public;`)
}

const { seed } = await import('./seed')
await seed()
await closeDb()
console.log('Database reset and reseeded.')
