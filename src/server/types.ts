import type { Actor } from '~/shared/types'

export type AppEnv = {
  Variables: {
    actor: Actor | null
  }
}
