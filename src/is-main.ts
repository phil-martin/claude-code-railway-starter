import { realpathSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** True when this module is the file node/tsx was asked to run. */
export function isMain(importMetaUrl: string): boolean {
  const entry = process.argv[1]
  if (!entry) return false
  try {
    return realpathSync(fileURLToPath(importMetaUrl)) === realpathSync(entry)
  } catch {
    return false
  }
}
