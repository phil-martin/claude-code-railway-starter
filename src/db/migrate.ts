import { env } from '~/env'
import { isMain } from '~/is-main'
import { closeDb, type Db, db } from './index'

/** Applies every migration in ./drizzle that has not run yet. Safe to re-run. */
export async function runMigrations(target: Db = db): Promise<void> {
  const config = { migrationsFolder: './drizzle' }
  if (env.dbKind === 'postgres') {
    const { migrate } = await import('drizzle-orm/node-postgres/migrator')
    await migrate(target, config)
  } else {
    const { migrate } = await import('drizzle-orm/pglite/migrator')
    // Same reasoning as src/db/index.ts: identical surface, different handle.
    await migrate(target as never, config)
  }
}

if (isMain(import.meta.url)) {
  await runMigrations()
  console.log('Database is up to date.')
  await closeDb()
}
