import { authClient } from './auth-client'
import { Button, Spinner } from './components/ui'
import { ForgotPasswordPage, ResetPasswordPage, SignInPage, SignUpPage } from './pages/auth'
import { HomePage } from './pages/Home'
/* demo:start */
import { NotesPage } from './pages/Notes'
/* demo:end */
import { Link, match, type Route, usePath } from './router'
import { useSession } from './session'

/**
 * Every page in the app.
 *
 * To add one: write the component, then add a line here. `public: true` means
 * it stays reachable when nobody is signed in.
 */
const routes: Route[] = [
  { path: '/', element: () => <HomePage /> },
  /* demo:start */
  { path: '/notes', element: () => <NotesPage /> },
  /* demo:end */
  { path: '/sign-in', element: () => <SignInPage /> },
  { path: '/sign-up', element: () => <SignUpPage /> },
  { path: '/forgot-password', element: () => <ForgotPasswordPage /> },
  { path: '/reset-password', element: () => <ResetPasswordPage /> },
]

const PUBLIC_PATHS = new Set(['/sign-in', '/sign-up', '/forgot-password', '/reset-password'])

export function App() {
  const path = usePath()
  const session = useSession()

  if (session.loading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <Spinner />
      </main>
    )
  }

  // Only ever true when the server is running with AUTH_MODE=accounts.
  const blocked = session.needsSignIn && !PUBLIC_PATHS.has(path)
  const route = match(routes, path)

  return (
    <div className="min-h-dvh bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Header />
      <main className="mx-auto max-w-2xl px-4 py-8">
        {blocked ? (
          <SignInPage />
        ) : route ? (
          route.element()
        ) : (
          <div className="space-y-3 py-10">
            <h1 className="text-xl font-semibold">Page not found</h1>
            <Link to="/" className="text-sm underline">
              Go back
            </Link>
          </div>
        )}
      </main>
    </div>
  )
}

function Header() {
  const session = useSession()

  return (
    <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
        <Link to="/" className="font-semibold tracking-tight">
          Starter
        </Link>

        {/* Nothing about accounts appears unless accounts are switched on. */}
        {session.accountsEnabled &&
          (session.actor ? (
            <div className="flex items-center gap-3">
              <span className="text-sm text-zinc-500">{session.actor.email}</span>
              <Button
                variant="quiet"
                onClick={async () => {
                  await authClient.signOut()
                  window.location.assign('/sign-in')
                }}
              >
                Sign out
              </Button>
            </div>
          ) : (
            <Link to="/sign-in" className="text-sm font-medium underline underline-offset-4">
              Sign in
            </Link>
          ))}
      </div>
    </header>
  )
}
