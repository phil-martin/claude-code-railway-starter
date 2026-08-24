import { eq } from 'drizzle-orm'
import type { Db } from './index'
import { user } from './schema'

/**
 * The ambient actor.
 *
 * When AUTH_MODE=none every request is performed by this one account. It is a
 * completely ordinary row in `user`, which is the whole trick: `notes.ownerId`
 * is populated identically whether or not anyone ever signs in, so turning
 * accounts on later is a configuration change rather than a migration.
 */
export const AMBIENT_USER_ID = 'ambient-actor'

export async function ensureAmbientUser(db: Db) {
  const now = new Date()
  await db
    .insert(user)
    .values({
      id: AMBIENT_USER_ID,
      name: 'You',
      email: 'ambient@localhost',
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing()

  const [row] = await db.select().from(user).where(eq(user.id, AMBIENT_USER_ID)).limit(1)
  if (!row) throw new Error('Could not create the built-in account.')
  return row
}
