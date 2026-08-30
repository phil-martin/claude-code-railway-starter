import { type ReactElement, useEffect, useState } from 'react'

/**
 * A very small router.
 *
 * Deliberately about forty lines of ordinary code rather than a dependency:
 * everything it does is visible on this screen. To add a page, add an entry to
 * the `routes` array in App.tsx.
 */

export function usePath(): string {
  const [path, setPath] = useState(() => window.location.pathname)

  useEffect(() => {
    const update = () => setPath(window.location.pathname)
    window.addEventListener('popstate', update)
    window.addEventListener('navigate', update)
    return () => {
      window.removeEventListener('popstate', update)
      window.removeEventListener('navigate', update)
    }
  }, [])

  return path
}

/** Moves to another page without reloading the browser. */
export function navigate(to: string) {
  if (to === window.location.pathname) return
  window.history.pushState({}, '', to)
  window.dispatchEvent(new Event('navigate'))
}

export function Link({
  to,
  children,
  className,
}: {
  to: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <a
      href={to}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault()
        navigate(to)
      }}
    >
      {children}
    </a>
  )
}

export type Route = { path: string; element: () => ReactElement }

export function match(routes: Route[], path: string): Route | undefined {
  return routes.find((r) => r.path === path)
}
