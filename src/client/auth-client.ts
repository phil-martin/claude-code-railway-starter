import { createAuthClient } from 'better-auth/react'

/**
 * Sign-up, sign-in and password reset.
 *
 * Only reachable when the server is running with AUTH_MODE=accounts. With
 * AUTH_MODE=none nothing in the app calls any of this and the screens that use
 * it are never rendered.
 */
export const authClient = createAuthClient({ basePath: '/api/auth' })
