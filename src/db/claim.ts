import { eq, getTableColumns, getTableName, isTable } from 'drizzle-orm'
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import { isMain } from '~/is-main'
import { AMBIENT_USER_ID } from './ambient'
import { closeDb, type Db, db, schema } from './index'
import { user } from './schema'

/**
 * Hands everything the built-in account owns to a real person.
 *
 *   npx tsx src/db/claim.ts someone@example.com
 *
 * This is the step that gets forgotten when an app which started with sign-in
 * switched off later turns it on: every existing row belongs to the ambient
 * account, so the first real person signs in and finds an empty app.
 *
 * Tables are discovered by having an `ownerId` column, so features added
 * later are covered without anyone remembering to edit this file.
 */

type OwnedTable = PgTable & { ownerId: PgColumn }

export function ownedTables(): OwnedTable[] {
  return (Object.values(schema) as unknown[]).filter(
    (value): value is OwnedTable =>
      isTable(value) && 'ownerId' in getTableColumns(value as PgTable),
  )
}

export type ClaimResult = { moved: number; byTable: Record<string, number> }

export async function claimAmbientData(target: Db, email: string): Promise<ClaimResult> {
  const [owner] = await target.select().from(user).where(eq(user.email, email)).limit(1)
  if (!owner) throw new Error(`No account with the address ${email}. Sign up first, then run this.`)
  if (owner.id === AMBIENT_USER_ID) throw new Error('That is the built-in account itself.')

  const byTable: Record<string, number> = {}
  let moved = 0

  for (const table of ownedTables()) {
    const rows = await target
      .update(table)
      .set({ ownerId: owner.id })
      .where(eq(table.ownerId, AMBIENT_USER_ID))
      .returning({ id: table.ownerId })
    if (rows.length) {
      byTable[getTableName(table)] = rows.length
      moved += rows.length
    }
  }

  return { moved, byTable }
}

if (isMain(import.meta.url)) {
  const email = process.argv[2]
  if (!email) {
    console.error('Usage: npx tsx src/db/claim.ts <email of the account to give it to>')
    process.exit(1)
  }
  try {
    const { moved, byTable } = await claimAmbientData(db, email)
    for (const [table, count] of Object.entries(byTable)) console.log(`  ${table}: ${count}`)
    console.log(
      moved ? `\nMoved ${moved} row(s) to ${email}.` : 'Nothing was owned by the built-in account.',
    )
  } catch (error) {
    console.error((error as Error).message)
    process.exitCode = 1
  } finally {
    await closeDb()
  }
}
