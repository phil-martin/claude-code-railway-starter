import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/**
 * Boots the whole server in-process against a throwaway database.
 *
 * Must be called before anything imports ~/env, because configuration is read
 * once at import time. That is why every test file calls this at the very top
 * and then uses dynamic import().
 */
export async function bootTestApp(authMode: 'none' | 'accounts') {
  process.env.NODE_ENV = 'test'
  process.env.AUTH_MODE = authMode
  process.env.DATABASE_URL = ''
  process.env.PGLITE_PATH = 'memory://'
  process.env.AUTH_SECRET = 'test-secret-not-used-anywhere-real'
  process.env.MAIL_DRIVER = 'dev'
  process.env.APP_URL = 'http://localhost:5173'

  // Keep each run's captured email separate from the developer's mailbox.
  const mailDir = mkdtempSync(join(tmpdir(), 'starter-mail-'))
  process.env.MAIL_DIR = mailDir

  const { db } = await import('~/db')
  const { runMigrations } = await import('~/db/migrate')
  const { ensureAmbientUser } = await import('~/db/ambient')
  await runMigrations()
  await ensureAmbientUser(db)

  const { app } = await import('~/server/app')
  return { app, db, mailDir }
}

/** Pulls the session cookie out of a response so later requests are signed in. */
export function cookieFrom(res: Response): string {
  return res.headers
    .getSetCookie()
    .map((c) => c.split(';')[0])
    .join('; ')
}
