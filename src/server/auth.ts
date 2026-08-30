import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db, schema } from '~/db'
import { env } from '~/env'
import { mailer } from './mail'

/**
 * Real accounts, used only when AUTH_MODE=accounts.
 *
 * When AUTH_MODE=none this object is still constructed but nothing is mounted
 * and nothing calls it -- see src/server/identity.ts. That is deliberate:
 * every table, every code path and every type stays identical between the two
 * modes, so turning accounts on is a config change and never a rewrite.
 */
export const auth = betterAuth({
  appName: 'Starter',
  baseURL: env.APP_URL,
  basePath: '/api/auth',
  secret: env.AUTH_SECRET || 'insecure-development-secret-run-doctor-to-fix',
  trustedOrigins: [env.APP_URL],
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    // Local development has no real mailbox, so requiring verification would
    // lock the first person out of their own app.
    requireEmailVerification: env.isProd,
    async sendResetPassword({ user, url }) {
      await mailer.send({
        to: user.email,
        subject: 'Reset your password',
        text: `Open this link to choose a new password:\n\n${url}\n\nIf you did not ask for this, ignore this email.`,
      })
    },
  },
  emailVerification: {
    sendOnSignUp: env.isProd,
    async sendVerificationEmail({ user, url }) {
      await mailer.send({
        to: user.email,
        subject: 'Confirm your email address',
        text: `Confirm your address by opening this link:\n\n${url}`,
      })
    },
  },
})
