import { mkdirSync } from 'node:fs'
import type { NodePgDatabase } from 'drizzle-orm/node-postgres'
import { env } from '~/env'
import * as schema from './schema'

/**
 * One dialect everywhere: Postgres.
 *
 * Locally that is PGlite -- real Postgres compiled to WebAssembly, running
 * inside this process, storing its files in .local/db. No install, no Docker,
 * and critically: the same SQL as production. There is deliberately no SQLite
 * option, because SQL that passes locally and fails in production is the one
 * bug nobody here can debug.
 */
export type Db = NodePgDatabase<typeof schema>

async function connect(): Promise<{ db: Db; close: () => Promise<void> }> {
  if (env.dbKind === 'postgres') {
    const { drizzle } = await import('drizzle-orm/node-postgres')
    const { Pool } = await import('pg')
    const pool = new Pool({
      connectionString: env.DATABASE_URL,
      ssl: env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
    })
    return { db: drizzle(pool, { schema }), close: () => pool.end() }
  }

  const dir = env.pgliteDir
  if (!dir.includes('://')) mkdirSync(dir, { recursive: true })
  const { drizzle } = await import('drizzle-orm/pglite')
  const { PGlite } = await import('@electric-sql/pglite')
  const client = new PGlite(dir)
  // Both drivers implement the same query surface; the driver-specific types
  // differ only in the connection handle, which no caller touches.
  return { db: drizzle(client, { schema }) as unknown as Db, close: () => client.close() }
}

const connection = await connect()

export const db = connection.db
export const closeDb = connection.close
export { schema }
