/* demo:start */
import { count } from 'drizzle-orm'
/* demo:end */
import { isMain } from '~/is-main'
import { AMBIENT_USER_ID, ensureAmbientUser } from './ambient'
import { closeDb, db } from './index'
import { runMigrations } from './migrate'
/* demo:start */
import { notes } from './schema'
/* demo:end */

/** Puts the database into a sensible starting state. Safe to run repeatedly. */
export async function seed(): Promise<{ created: number }> {
  await runMigrations()
  await ensureAmbientUser(db)
  let created = 0

  /* demo:start */
  const [existing] = await db.select({ n: count() }).from(notes)
  if ((existing?.n ?? 0) === 0) {
    await db.insert(notes).values([
      {
        title: 'Welcome',
        body: 'This note came with the starter. Ask Claude to change anything you see here.',
        ownerId: AMBIENT_USER_ID,
      },
      {
        title: 'Try editing me',
        body: 'Notes are the example feature. Deleting them will not break the app.',
        ownerId: AMBIENT_USER_ID,
      },
    ])
    created = 2
  }
  /* demo:end */

  return { created }
}

if (isMain(import.meta.url)) {
  const { created } = await seed()
  console.log(created ? `Seeded ${created} example rows.` : 'Already seeded; nothing to do.')
  await closeDb()
}
