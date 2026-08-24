import { beforeAll, describe, expect, it } from 'vitest'
import { bootTestApp, cookieFrom } from './setup-app'

/**
 * Tests for the example feature. `npm run eject-demo` deletes this file along
 * with the feature itself.
 */
describe('notes', () => {
  let app: Awaited<ReturnType<typeof bootTestApp>>['app']

  const signUp = (email: string) =>
    app.request('/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, name: email, password: 'correct-horse-battery' }),
    })

  const addNote = (title: string, cookie: string) =>
    app.request('/api/notes', {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie },
      body: JSON.stringify({ title }),
    })

  beforeAll(async () => {
    ;({ app } = await bootTestApp('accounts'))
  })

  it('explains bad input in one sentence', async () => {
    const cookie = cookieFrom(await signUp('input@example.com'))
    const res = await addNote('', cookie)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Give it a title.' })
  })

  it('records an owner and reads back only that owner’s rows', async () => {
    const ada = cookieFrom(await signUp('ada@example.com'))
    const grace = cookieFrom(await signUp('grace@example.com'))

    const created = await addNote('Ada only', ada)
    expect(created.status).toBe(201)

    const adaSees = (await (
      await app.request('/api/notes', { headers: { cookie: ada } })
    ).json()) as unknown[]
    const graceSees = (await (
      await app.request('/api/notes', { headers: { cookie: grace } })
    ).json()) as unknown[]

    expect(adaSees).toHaveLength(1)
    expect(graceSees).toHaveLength(0)
  })

  it('will not let one person delete another’s row', async () => {
    const ada = cookieFrom(await signUp('ada2@example.com'))
    const grace = cookieFrom(await signUp('grace2@example.com'))

    const note = (await (await addNote('Ada only', ada)).json()) as { id: string }
    const res = await app.request(`/api/notes/${note.id}`, {
      method: 'DELETE',
      headers: { cookie: grace },
    })
    expect(res.status).toBe(404)
  })
})
