import { getAuthTables } from 'better-auth/db'
import { getTableColumns } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { account, session, user, verification } from '~/db/schema'

/**
 * Version-drift guard.
 *
 * better-auth decides what columns its four tables need. When it is upgraded
 * and adds one, this test fails immediately with the missing name -- instead
 * of the app returning 500 on the first sign-up after deploy, which is how we
 * found out the last time.
 */
describe('identity tables match what better-auth expects', () => {
  const required = getAuthTables({ emailAndPassword: { enabled: true } })
  const ours = { user, session, account, verification }

  for (const [table, definition] of Object.entries(required)) {
    it(`${table} has every required column`, () => {
      const drizzleTable = ours[table as keyof typeof ours]
      expect(drizzleTable, `no Drizzle table for "${table}"`).toBeDefined()

      // better-auth's Drizzle adapter looks fields up by property name on the
      // table object, not by SQL column name, so that is what must match.
      const present = new Set(Object.keys(getTableColumns(drizzleTable)))

      for (const [field, spec] of Object.entries(definition.fields)) {
        const property = (spec as { fieldName?: string }).fieldName ?? field
        expect(present, `${table}.${property} is missing from src/db/schema.ts`).toContain(property)
      }
      expect(present).toContain('id')
    })
  }
})
