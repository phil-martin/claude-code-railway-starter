/** Shared between server and browser. Keep it free of imports. */

export type Actor = {
  id: string
  name: string
  email: string
  /** True when this is the built-in account used while AUTH_MODE=none. */
  isAmbient: boolean
}

export type AuthMode = 'none' | 'accounts'

export type MeResponse = {
  authMode: AuthMode
  actor: Actor | null
}
