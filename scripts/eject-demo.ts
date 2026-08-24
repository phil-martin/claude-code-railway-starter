import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

/**
 * Removes the example "notes" feature.
 *
 * Everything demo-related is either a whole file or a block wrapped in
 * `demo:start` / `demo:end` markers, so removing it is exact rather than a
 * guess. Run `npm run db:generate` afterwards to record the dropped table.
 */

const FILES = [
  'src/server/routes/notes.ts',
  'src/client/pages/Notes.tsx',
  'tests/e2e/smoke.spec.ts',
  'tests/unit/notes-demo.test.ts',
]

const EDIT = ['src/db/schema.ts', 'src/db/seed.ts', 'src/client/App.tsx', 'src/server/app.ts']

const BLOCK = /[ \t]*\/\* demo:start[\s\S]*?demo:end \*\/\n?/g

let removed = 0
for (const file of FILES) {
  if (existsSync(file)) {
    rmSync(file)
    console.log(`removed ${file}`)
    removed++
  }
}

for (const file of EDIT) {
  if (!existsSync(file)) continue
  const before = readFileSync(file, 'utf8')
  const after = before.replace(BLOCK, '')
  if (after !== before) {
    writeFileSync(file, after)
    console.log(`cleaned ${file}`)
    removed++
  }
}

if (!removed) {
  console.log('The demo feature is already gone.')
} else {
  console.log('\nNext: npm run db:generate  (records the dropped table)')
  console.log('Then: npm run verify')
}
