import { readFileSync } from 'node:fs'
import { sql } from 'drizzle-orm'
import { env } from '~/env'
import { isMain } from '~/is-main'
import type { Db } from './index'

export type MigrationStatus = {
  dbKind: 'postgres' | 'pglite'
  applied: number
  total: number
  pending: number
}

/** How many migration files exist on disk. */
function totalMigrations(): number {
  try {
    const journal = JSON.parse(readFileSync('drizzle/meta/_journal.json', 'utf8')) as {
      entries?: unknown[]
    }
    return journal.entries?.length ?? 0
  } catch {
    return 0
  }
}

/** How many have actually run against this database. */
export async function migrationStatus(db: Db): Promise<MigrationStatus> {
  const total = totalMigrations()
  let applied = 0
  try {
    const result = await db.execute<{ n: number | string }>(
      sql`select count(*)::int as n from drizzle.__drizzle_migrations`,
    )
    const rows = (result as unknown as { rows?: { n: number | string }[] }).rows ?? []
    applied = Number(rows[0]?.n ?? 0)
  } catch {
    // The table only exists once something has been migrated.
    applied = 0
  }
  return { dbKind: env.dbKind, applied, total, pending: Math.max(0, total - applied) }
}

if (isMain(import.meta.url)) {
  const { db, closeDb } = await import('./index')
  try {
    console.log(JSON.stringify(await migrationStatus(db)))
  } finally {
    await closeDb()
  }
}
