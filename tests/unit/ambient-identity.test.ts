import { beforeAll, describe, expect, it } from 'vitest'
import type { MeResponse } from '~/shared/types'
import { bootTestApp } from './setup-app'

/** AUTH_MODE=none: nobody signs in, but everything still has an owner. */
describe('with accounts turned off', () => {
  let app: Awaited<ReturnType<typeof bootTestApp>>['app']

  beforeAll(async () => {
    ;({ app } = await bootTestApp('none'))
  })

  it('always reports the same built-in actor', async () => {
    const body = (await (await app.request('/api/me')).json()) as MeResponse
    expect(body.authMode).toBe('none')
    expect(body.actor?.isAmbient).toBe(true)
  })

  it('does not expose sign-in endpoints at all', async () => {
    const res = await app.request('/api/auth/sign-in/email', { method: 'POST' })
    expect(res.status).toBe(404)
  })

  it('lets an anonymous visitor read and write, and records an owner', async () => {
    const created = await app.request('/api/notes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Volume of a cylinder', body: 'pi r^2 h' }),
    })
    expect(created.status).toBe(201)
    const note = (await created.json()) as { id: string; ownerId: string }
    expect(note.ownerId).toBe('ambient-actor')

    const list = (await (await app.request('/api/notes')).json()) as unknown[]
    expect(list).toHaveLength(1)
  })

  it('explains bad input in one sentence', async () => {
    const res = await app.request('/api/notes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: '' }),
    })
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Give it a title.' })
  })
})
