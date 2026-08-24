import 'dotenv/config'
import { z } from 'zod'

if (typeof window !== 'undefined') {
  throw new Error(
    'src/env.ts holds server secrets and must never be imported from client code. ' +
      'Use src/client/config.ts for anything the browser needs.',
  )
}

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  APP_URL: z.string().default('http://localhost:5173'),

  AUTH_MODE: z.enum(['none', 'accounts']).default('none'),
  AUTH_SECRET: z.string().default(''),

  DATABASE_URL: z.string().default(''),
  /** Where embedded Postgres keeps its files. 'memory://' makes it ephemeral. */
  PGLITE_PATH: z.string().default('.local/db'),

  MAIL_DRIVER: z.enum(['dev', 'resend', 'none']).default('dev'),
  /** Where the dev mailer parks captured messages. */
  MAIL_DIR: z.string().default('.local/mail'),
  MAIL_FROM: z.string().default('noreply@localhost'),
  RESEND_API_KEY: z.string().default(''),
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  const issues = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n')
  throw new Error(`Configuration in .env is not valid:\n${issues}\n\nRun ./doctor --fix`)
}

const raw = parsed.data
const isProd = raw.NODE_ENV === 'production'

export const env = {
  ...raw,
  /** Where embedded Postgres keeps its files when DATABASE_URL is unset. */
  pgliteDir: raw.PGLITE_PATH,
  isProd,
  isDev: !isProd,
  /** 'postgres' = a real server via DATABASE_URL. 'pglite' = embedded, in-process. */
  dbKind: (raw.DATABASE_URL ? 'postgres' : 'pglite') as 'postgres' | 'pglite',
  authEnabled: raw.AUTH_MODE === 'accounts',
} as const

// Things that are merely inconvenient locally but are outright broken in
// production. Fail at boot rather than at 3am.
if (isProd) {
  const fatal: string[] = []
  if (!raw.AUTH_SECRET) fatal.push('AUTH_SECRET must be set in production.')
  if (!raw.DATABASE_URL) fatal.push('DATABASE_URL must be set in production.')
  if (env.authEnabled && raw.MAIL_DRIVER !== 'resend') {
    fatal.push(
      'AUTH_MODE=accounts needs MAIL_DRIVER=resend in production, or nobody can reset a password.',
    )
  }
  if (fatal.length) throw new Error(`Cannot start:\n${fatal.map((m) => `  - ${m}`).join('\n')}`)
}
