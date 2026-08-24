import { useState } from 'react'
import { authClient } from '../auth-client'
import { Button, Card, Field, Input, Notice } from '../components/ui'
import { Link, navigate } from '../router'

/* These screens are only ever reachable when the server runs with
   AUTH_MODE=accounts. With AUTH_MODE=none they are never rendered and the
   endpoints behind them do not exist. */

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-sm space-y-4 py-10">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <Card className="space-y-4">{children}</Card>
    </div>
  )
}

export function SignInPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error: failure } = await authClient.signIn.email({ email, password })
    setBusy(false)
    if (failure) return setError(failure.message ?? 'Those details were not accepted.')
    window.location.assign('/')
  }

  return (
    <Shell title="Sign in">
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password">
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>
        <Notice>{error}</Notice>
        <Button type="submit" className="w-full" disabled={busy}>
          Sign in
        </Button>
      </form>
      <p className="text-sm text-zinc-500">
        <Link to="/forgot-password" className="underline">
          Forgot your password?
        </Link>
        {' · '}
        <Link to="/sign-up" className="underline">
          Create an account
        </Link>
      </p>
    </Shell>
  )
}

export function SignUpPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error: failure } = await authClient.signUp.email({ email, password, name })
    setBusy(false)
    if (failure) return setError(failure.message ?? 'That account could not be created.')
    window.location.assign('/')
  }

  return (
    <Shell title="Create an account">
      <form className="space-y-4" onSubmit={submit}>
        <Field label="Name">
          <Input value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>
        <Field label="Email">
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="Password">
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={8}
            required
          />
        </Field>
        <Notice>{error}</Notice>
        <Button type="submit" className="w-full" disabled={busy}>
          Create account
        </Button>
      </form>
      <p className="text-sm text-zinc-500">
        <Link to="/sign-in" className="underline">
          I already have one
        </Link>
      </p>
    </Shell>
  )
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const { error: failure } = await authClient.requestPasswordReset({
      email,
      redirectTo: '/reset-password',
    })
    if (failure) return setError(failure.message ?? 'That did not work.')
    setSent(true)
  }

  return (
    <Shell title="Reset your password">
      {sent ? (
        <Notice tone="ok">
          If that address has an account, a reset link is on its way. In local development it lands
          in the mailbox at{' '}
          <a href="/__dev/mail" className="underline">
            /__dev/mail
          </a>
          .
        </Notice>
      ) : (
        <form className="space-y-4" onSubmit={submit}>
          <Field label="Email">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Notice>{error}</Notice>
          <Button type="submit" className="w-full">
            Send reset link
          </Button>
        </form>
      )}
    </Shell>
  )
}

export function ResetPasswordPage() {
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const token = new URLSearchParams(window.location.search).get('token') ?? ''

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    const { error: failure } = await authClient.resetPassword({ newPassword: password, token })
    if (failure) return setError(failure.message ?? 'That link may have expired.')
    navigate('/sign-in')
  }

  return (
    <Shell title="Choose a new password">
      {token ? (
        <form className="space-y-4" onSubmit={submit}>
          <Field label="New password">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </Field>
          <Notice>{error}</Notice>
          <Button type="submit" className="w-full">
            Save new password
          </Button>
        </form>
      ) : (
        <Notice>This link is missing its token. Request a new one.</Notice>
      )}
    </Shell>
  )
}
