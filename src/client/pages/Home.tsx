import { Card } from '../components/ui'
import { Link } from '../router'
import { useSession } from '../session'

/**
 * The first screen. Part of the foundation: it survives `npm run eject-demo`.
 *
 * Its job is to tell whoever just cloned this what to say next.
 */
export function HomePage() {
  const session = useSession()

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">You’re up and running</h1>
        <p className="mt-1 text-sm text-zinc-500">
          This page, and everything else here, is yours to change. Describe what you want and Claude
          will build it.
        </p>
      </div>

      <Card className="space-y-3">
        <h2 className="font-medium">Try saying</h2>
        <ul className="space-y-1.5 text-sm text-zinc-600 dark:text-zinc-400">
          <li>“Make the front page a calculator for the volume of a room.”</li>
          <li>“Let people save what they calculate and see it again later.”</li>
          <li>“Put it on the internet so I can send someone a link.”</li>
        </ul>
      </Card>

      {/* demo:start */}
      <Card className="space-y-2">
        <h2 className="font-medium">There’s an example in here</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          A small notes feature ships with the starter so there is something real to look at.{' '}
          <Link to="/notes" className="underline underline-offset-4">
            Open it
          </Link>
          , or ask Claude to remove it.
        </p>
      </Card>
      {/* demo:end */}

      <p className="text-xs text-zinc-400">
        {session.accountsEnabled
          ? 'Sign-in is switched on for this app.'
          : 'Sign-in is switched off, so everyone who opens this app sees the same thing.'}
      </p>
    </div>
  )
}
