import { hc } from 'hono/client'
import type { ApiType } from '~/server/app'

/**
 * Typed calls to our own API.
 *
 * The types come straight from the server routes -- there is no schema file to
 * keep in sync and no code generation step. Change a route and every caller
 * that no longer matches fails `npm run typecheck` immediately.
 *
 * Only the *type* crosses this boundary; no server code is sent to the browser.
 */
export const api = hc<ApiType>('/api')

/** Turns a non-2xx response into the one-sentence message the server sent. */
export async function unwrap<T>(res: Response & { json: () => Promise<unknown> }): Promise<T> {
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error ?? 'That did not work. Please try again.')
  }
  return (await res.json()) as T
}
