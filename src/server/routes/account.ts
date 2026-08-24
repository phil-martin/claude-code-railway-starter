import { zValidator } from '@hono/zod-validator'
import { eq } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { db } from '~/db'
import { user } from '~/db/schema'
import type { Actor } from '~/shared/types'
import { requireActor } from '../identity'
import type { AppEnv } from '../types'
import { orFail } from '../validate'

/**
 * The signed-in person's own record.
 *
 * Part of the foundation, not the demo. It is also the reference example of a
 * protected route: call requireActor(c) and the rest reads the same whether
 * accounts are on or off.
 */
export const accountRoutes = new Hono<AppEnv>()
  .get('/', (c) => c.json(requireActor(c)))
  .patch(
    '/',
    zValidator('json', z.object({ name: z.string().min(1).max(100) }), orFail),
    async (c) => {
      const actor = requireActor(c)
      const [row] = await db
        .update(user)
        .set({ name: c.req.valid('json').name, updatedAt: new Date() })
        .where(eq(user.id, actor.id))
        .returning()
      return c.json<Actor>({
        id: row!.id,
        name: row!.name,
        email: row!.email,
        isAmbient: actor.isAmbient,
      })
    },
  )
