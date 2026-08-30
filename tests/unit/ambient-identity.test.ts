import { beforeAll, describe, expect, it } from 'vitest'
import type { Actor, MeResponse } from '~/shared/types'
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

  it('lets a protected route through without anyone signing in', async () => {
    const res = await app.request('/api/account')
    expect(res.status).toBe(200)
    const actor = (await res.json()) as Actor
    expect(actor.id).toBe('ambient-actor')
  })

  it('still writes changes against a real identity', async () => {
    const res = await app.request('/api/account', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'The Calculator' }),
    })
    expect(res.status).toBe(200)
    expect((await res.json()) as Actor).toMatchObject({
      id: 'ambient-actor',
      name: 'The Calculator',
    })
  })
})
