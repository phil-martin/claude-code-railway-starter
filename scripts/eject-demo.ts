import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

/**
 * Removes the example "notes" feature.
 *
 * Everything demo-related is either a whole file or a block wrapped in
 * `demo:start` / `demo:end` markers, so removal is exact rather than a guess.
 */

const FILES = [
  'src/server/routes/notes.ts',
  'src/client/pages/Notes.tsx',
  'tests/e2e/notes.spec.ts',
  'tests/unit/notes-demo.test.ts',
]

const EDIT = [
  'src/db/schema.ts',
  'src/db/seed.ts',
  'src/server/app.ts',
  'src/client/App.tsx',
  'src/client/pages/Home.tsx',
]

/** Matches both `/* demo:start *​/` and the JSX form `{/* demo:start *​/}`. */
const BLOCK = /[ \t]*\{?\/\* demo:start[\s\S]*?demo:end \*\/\}?\n?/g

let changed = 0

for (const file of FILES) {
  if (existsSync(file)) {
    rmSync(file)
    console.log(`removed  ${file}`)
    changed++
  }
}

for (const file of EDIT) {
  if (!existsSync(file)) continue
  const before = readFileSync(file, 'utf8')
  const after = before.replace(BLOCK, '')
  if (after !== before) {
    writeFileSync(file, after)
    console.log(`cleaned  ${file}`)
    changed++
  }
}

if (!changed) {
  console.log('The example feature is already gone.')
  process.exit(0)
}

// Removing the blocks leaves imports behind that nothing uses any more.
// --unsafe is what lets Biome delete them; best effort, so a non-zero exit
// here is reported rather than fatal.
console.log('\ntidying up…')
try {
  execFileSync('npx', ['biome', 'check', '--write', '--unsafe', '.'], { stdio: 'inherit' })
} catch {
  console.log('(could not tidy automatically -- run: npm run format)')
}

console.log('\nDone. Next:')
console.log('  npm run db:generate   # record the dropped table')
console.log('  npm run verify')
