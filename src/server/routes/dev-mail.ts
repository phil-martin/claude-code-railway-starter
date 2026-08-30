import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { Hono } from 'hono'
import { DEV_MAIL_DIR } from '../mail'
import type { AppEnv } from '../types'

type Stored = { to: string; subject: string; text: string; sentAt: string }

function readAll(): Stored[] {
  try {
    return readdirSync(DEV_MAIL_DIR)
      .filter((f) => f.endsWith('.json'))
      .sort()
      .reverse()
      .slice(0, 50)
      .map((f) => JSON.parse(readFileSync(join(DEV_MAIL_DIR, f), 'utf8')) as Stored)
  } catch {
    return []
  }
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!)

const linkify = (s: string) => escapeHtml(s).replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>')

/**
 * The local mailbox. Every email the app "sends" while MAIL_DRIVER=dev lands
 * here instead of the internet, so password resets can be tested without an
 * email account, an API key or a domain.
 */
export const devMailRoutes = new Hono<AppEnv>()
  .get('/mail', (c) => {
    const messages = readAll()
    const body = messages.length
      ? messages
          .map(
            (m) => `<article>
              <h2>${escapeHtml(m.subject)}</h2>
              <p class="meta">to ${escapeHtml(m.to)} &middot; ${escapeHtml(m.sentAt)}</p>
              <pre>${linkify(m.text)}</pre>
            </article>`,
          )
          .join('')
      : '<p class="meta">No email yet. Trigger a password reset and refresh.</p>'

    return c.html(`<!doctype html><meta charset="utf-8"><title>Local mailbox</title>
      <style>
        body{font:15px/1.6 system-ui,sans-serif;max-width:44rem;margin:3rem auto;padding:0 1rem;color:#111}
        article{border:1px solid #e3e3e3;border-radius:10px;padding:1rem 1.25rem;margin:1rem 0}
        h1{font-size:1.3rem} h2{font-size:1rem;margin:0}
        .meta{color:#666;font-size:.85rem}
        pre{white-space:pre-wrap;word-break:break-word;background:#fafafa;padding:.75rem;border-radius:6px}
        @media(prefers-color-scheme:dark){
          body{background:#111;color:#eee} article{border-color:#333}
          pre{background:#1a1a1a} .meta{color:#999} a{color:#7ab7ff}
        }
      </style>
      <h1>Local mailbox</h1>
      <p class="meta">Nothing here was really sent. MAIL_DRIVER=dev.</p>
      ${body}`)
  })
  .get('/mail.json', (c) => c.json(readAll()))
