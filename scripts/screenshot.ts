import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { chromium } from '@playwright/test'

/**
 * Takes a picture of a page in the running app.
 *
 *   npm run screenshot -- /                 .claude/screens/home.png
 *   npm run screenshot -- /sign-in          .claude/screens/sign-in.png
 *
 * Starts the app first if it is not already running, and stops it again
 * afterwards. This is how Claude shows someone what changed when reading a
 * diff is not an option.
 */

const path = process.argv[2] ?? '/'
const output = resolve(process.argv[3] ?? '.claude/screens/page.png')
const BASE = 'http://localhost:5173'
const HEALTH = `${BASE}/api/health`

async function reachable(): Promise<boolean> {
  try {
    return (await fetch(HEALTH, { signal: AbortSignal.timeout(1500) })).ok
  } catch {
    return false
  }
}

async function waitUntilReady(timeoutMs: number): Promise<boolean> {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await reachable()) return true
    await new Promise((r) => setTimeout(r, 500))
  }
  return false
}

let started: ReturnType<typeof spawn> | null = null

if (!(await reachable())) {
  started = spawn('npm', ['run', 'dev'], { stdio: 'ignore', detached: true })
  if (!(await waitUntilReady(120_000))) {
    started.kill('SIGTERM')
    throw new Error('The app did not start within two minutes. Run ./doctor to find out why.')
  }
}

try {
  const browser = await chromium.launch(
    process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  )
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } })
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(e.message))

  const response = await page.goto(`${BASE}${path}`, { waitUntil: 'networkidle' })
  mkdirSync(dirname(output), { recursive: true })
  await page.screenshot({ path: output, fullPage: true })
  await browser.close()

  console.log(output)
  if (response && !response.ok()) console.error(`Page returned ${response.status()}.`)
  for (const p of problems) console.error(`Browser error: ${p}`)
  if (problems.length) process.exitCode = 1
} finally {
  if (started?.pid) {
    try {
      process.kill(-started.pid, 'SIGTERM')
    } catch {
      started.kill('SIGTERM')
    }
  }
}
