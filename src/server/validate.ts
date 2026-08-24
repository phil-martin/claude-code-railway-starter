import { HTTPException } from 'hono/http-exception'

/**
 * Turns a schema failure into one plain sentence.
 *
 * Raw validation errors are a wall of JSON that nobody outside this file
 * should ever have to look at. Pass this as the third argument to zValidator.
 */
// biome-ignore lint/suspicious/noExplicitAny: deliberately generic over every schema
export function orFail(result: any) {
  if (!result?.success) {
    const message: string = result?.error?.issues?.[0]?.message ?? 'That input is not valid.'
    throw new HTTPException(400, { message })
  }
}
