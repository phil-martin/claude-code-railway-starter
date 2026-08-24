import type { Context } from 'hono'
import { createMiddleware } from 'hono/factory'
import { HTTPException } from 'hono/http-exception'
import { db } from '~/db'
import { ensureAmbientUser } from '~/db/ambient'
import { env } from '~/env'
import type { Actor } from '~/shared/types'
import { auth } from './auth'
import type { AppEnv } from './types'

/**
 * Who is doing this?
 *
 * There is always an answer. With AUTH_MODE=none the answer is the same
 * built-in account every time and no one is ever asked to sign in; with
 * AUTH_MODE=accounts it is whoever holds the session cookie.
 *
 * Route handlers call requireActor() and are identical in both modes.
 */

let ambient: Actor | null = null

async function ambientActor(): Promise<Actor> {
  if (!ambient) {
    const row = await ensureAmbientUser(db)
    ambient = { id: row.id, name: row.name, email: row.email, isAmbient: true }
  }
  return ambient
}

export const withIdentity = createMiddleware<AppEnv>(async (c, next) => {
  if (!env.authEnabled) {
    c.set('actor', await ambientActor())
    return next()
  }

  const session = await auth.api.getSession({ headers: c.req.raw.headers })
  c.set(
    'actor',
    session?.user
      ? {
          id: session.user.id,
          name: session.user.name,
          email: session.user.email,
          isAmbient: false,
        }
      : null,
  )
  return next()
})

/**
 * The actor for this request. Never returns null: when AUTH_MODE=none it is
 * the built-in account, and when AUTH_MODE=accounts an unauthenticated caller
 * gets a 401 before the handler body runs.
 */
export function requireActor(c: Context<AppEnv>): Actor {
  const actor = c.get('actor')
  if (!actor) throw new HTTPException(401, { message: 'Please sign in first.' })
  return actor
}

/** The actor, or null if nobody is signed in. Only useful in accounts mode. */
export function currentActor(c: Context<AppEnv>): Actor | null {
  return c.get('actor')
}
