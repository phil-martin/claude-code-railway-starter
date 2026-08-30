import { zValidator } from '@hono/zod-validator'
import { and, desc, eq } from 'drizzle-orm'
import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { z } from 'zod'
import { db } from '~/db'
import { notes } from '~/db/schema'
import { requireActor } from '../identity'
import type { AppEnv } from '../types'
import { orFail } from '../validate'

/* Demo feature. `npm run eject-demo` deletes this file. */

const noteInput = z.object({
  title: z.string().min(1, 'Give it a title.').max(200),
  body: z.string().max(20_000).default(''),
})

export const notesRoutes = new Hono<AppEnv>()
  .get('/', async (c) => {
    const actor = requireActor(c)
    const rows = await db
      .select()
      .from(notes)
      .where(eq(notes.ownerId, actor.id))
      .orderBy(desc(notes.updatedAt))
    return c.json(rows)
  })
  .post('/', zValidator('json', noteInput, orFail), async (c) => {
    const actor = requireActor(c)
    const input = c.req.valid('json')
    const [row] = await db
      .insert(notes)
      .values({ ...input, ownerId: actor.id })
      .returning()
    return c.json(row!, 201)
  })
  .patch('/:id', zValidator('json', noteInput.partial(), orFail), async (c) => {
    const actor = requireActor(c)
    const [row] = await db
      .update(notes)
      .set({ ...c.req.valid('json'), updatedAt: new Date() })
      .where(and(eq(notes.id, c.req.param('id')), eq(notes.ownerId, actor.id)))
      .returning()
    if (!row) throw new HTTPException(404, { message: 'No such note.' })
    return c.json(row)
  })
  .delete('/:id', async (c) => {
    const actor = requireActor(c)
    const [row] = await db
      .delete(notes)
      .where(and(eq(notes.id, c.req.param('id')), eq(notes.ownerId, actor.id)))
      .returning({ id: notes.id })
    if (!row) throw new HTTPException(404, { message: 'No such note.' })
    return c.json({ id: row.id })
  })
