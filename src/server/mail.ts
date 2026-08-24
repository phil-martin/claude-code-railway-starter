import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { env } from '~/env'

export type Message = {
  to: string
  subject: string
  text: string
  html?: string
}

export interface Mailer {
  readonly name: string
  send(message: Message): Promise<void>
}

/** Where the dev mailer parks messages so tests and humans can read them. */
export const DEV_MAIL_DIR = env.MAIL_DIR

/**
 * Local mailer. Nothing leaves the machine: messages are written to
 * .local/mail and rendered at /__dev/mail, and any link in the body is
 * printed to the terminal. Password reset works end to end with no account
 * anywhere and no API key.
 */
const devMailer: Mailer = {
  name: 'dev',
  async send(message) {
    mkdirSync(DEV_MAIL_DIR, { recursive: true })
    const record = { ...message, sentAt: new Date().toISOString() }
    const file = join(DEV_MAIL_DIR, `${Date.now()}-${crypto.randomUUID().slice(0, 8)}.json`)
    writeFileSync(file, JSON.stringify(record, null, 2))

    const link = message.text.match(/https?:\/\/\S+/)?.[0]
    console.log(`\n  Email to ${message.to}: ${message.subject}`)
    if (link) console.log(`  Link: ${link}`)
    console.log(`  All local email: ${env.APP_URL}/__dev/mail\n`)
  },
}

const resendMailer: Mailer = {
  name: 'resend',
  async send(message) {
    const { Resend } = await import('resend')
    const client = new Resend(env.RESEND_API_KEY)
    const { error } = await client.emails.send({
      from: env.MAIL_FROM,
      to: message.to,
      subject: message.subject,
      text: message.text,
      ...(message.html ? { html: message.html } : {}),
    })
    if (error) throw new Error(`Resend refused the message: ${error.message}`)
  },
}

const nullMailer: Mailer = {
  name: 'none',
  async send(message) {
    console.warn(`Dropped email to ${message.to} (MAIL_DRIVER=none): ${message.subject}`)
  },
}

export const mailer: Mailer =
  env.MAIL_DRIVER === 'resend' ? resendMailer : env.MAIL_DRIVER === 'none' ? nullMailer : devMailer
