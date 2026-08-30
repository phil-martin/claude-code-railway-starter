import { beforeAll, describe, expect, it } from 'vitest'
import { bootTestApp, cookieFrom } from './setup-app'

/**
 * Turning sign-in on later must not orphan the work done before it.
 * This is the step that is easy to forget and impossible to notice until
 * somebody signs in and finds an empty app.
 */
describe('handing the built-in account’s data to a real person', () => {
  let app: Awaited<ReturnType<typeof bootTestApp>>['app']
  let db: Awaited<ReturnType<typeof bootTestApp>>['db']

  beforeAll(async () => {
    ;({ app, db } = await bootTestApp('none'))
  })

  it('discovers owned tables by their shape, not a hand-kept list', async () => {
    const { getTableName } = await import('drizzle-orm')
    const { ownedTables } = await import('~/db/claim')

    const names = ownedTables().map(getTableName)
    expect(names).toContain('notes')
    // Identity tables are not owned by anyone and must never be reassigned.
    expect(names).not.toContain('user')
    expect(names).not.toContain('session')
  })

  it('moves rows created before anyone signed in', async () => {
    // Something gets made while sign-in is off, so it belongs to nobody in particular.
    const created = await app.request('/api/notes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Made before sign-in existed' }),
    })
    expect(created.status).toBe(201)
    expect(((await created.json()) as { ownerId: string }).ownerId).toBe('ambient-actor')

    // A real account appears later.
    const { user } = await import('~/db/schema')
    await db.insert(user).values({
      id: 'real-person',
      name: 'Ada',
      email: 'ada@example.com',
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    const { claimAmbientData } = await import('~/db/claim')
    const result = await claimAmbientData(db, 'ada@example.com')

    expect(result.moved).toBeGreaterThan(0)
    expect(result.byTable.notes).toBeGreaterThan(0)

    const { notes } = await import('~/db/schema')
    const rows = await db.select().from(notes)
    expect(rows.every((r) => r.ownerId === 'real-person')).toBe(true)
  })

  it('refuses an address that has no account', async () => {
    const { claimAmbientData } = await import('~/db/claim')
    await expect(claimAmbientData(db, 'nobody@example.com')).rejects.toThrow(/No account/)
  })
})
