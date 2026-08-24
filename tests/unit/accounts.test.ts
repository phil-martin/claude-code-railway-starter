import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import type { MeResponse } from '~/shared/types'
import { bootTestApp, cookieFrom } from './setup-app'

/** AUTH_MODE=accounts: the same routes, now behind a real session. */
describe('with accounts turned on', () => {
  let app: Awaited<ReturnType<typeof bootTestApp>>['app']
  let mailDir: string

  const signUp = (email: string, name: string) =>
    app.request('/api/auth/sign-up/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, name, password: 'correct-horse-battery' }),
    })

  beforeAll(async () => {
    ;({ app, mailDir } = await bootTestApp('accounts'))
  })

  it('turns strangers away from protected routes', async () => {
    const res = await app.request('/api/account')
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Please sign in first.' })
  })

  it('still answers who-am-I for a visitor, with nobody', async () => {
    const body = (await (await app.request('/api/me')).json()) as MeResponse
    expect(body).toEqual({ authMode: 'accounts', actor: null })
  })

  it('signs someone up and recognises them afterwards', async () => {
    const res = await signUp('ada@example.com', 'Ada')
    expect(res.status).toBe(200)

    const me = (await (
      await app.request('/api/me', { headers: { cookie: cookieFrom(res) } })
    ).json()) as MeResponse
    expect(me.actor?.email).toBe('ada@example.com')
    expect(me.actor?.isAmbient).toBe(false)
  })

  it('delivers a working password reset link without any email account', async () => {
    await signUp('reset@example.com', 'Reset')
    const res = await app.request('/api/auth/request-password-reset', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'reset@example.com', redirectTo: '/reset-password' }),
    })
    expect(res.status).toBe(200)

    const messages = readdirSync(mailDir)
      .filter((f) => f.endsWith('.json'))
      .map(
        (f) => JSON.parse(readFileSync(join(mailDir, f), 'utf8')) as { to: string; text: string },
      )
    const sent = messages.find((m) => m.to === 'reset@example.com')

    expect(sent, 'no reset email was captured in the local mailbox').toBeDefined()
    expect(sent?.text).toMatch(/https?:\/\/\S+reset-password/)
  })
})
