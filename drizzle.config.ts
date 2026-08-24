import { defineConfig } from 'drizzle-kit'
import { env } from './src/env'

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  ...(env.dbKind === 'postgres'
    ? { dbCredentials: { url: env.DATABASE_URL } }
    : { driver: 'pglite' as const, dbCredentials: { url: env.pgliteDir } }),
})
