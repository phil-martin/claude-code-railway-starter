import { useQuery } from '@tanstack/react-query'
import type { MeResponse } from '~/shared/types'
import { api, unwrap } from './api'

/**
 * Who is using the app, and whether signing in is even a concept here.
 *
 * With AUTH_MODE=none this always resolves to the built-in account and
 * `needsSignIn` is never true, so no sign-in screen is ever shown.
 */
export function useSession() {
  const query = useQuery({
    queryKey: ['me'],
    queryFn: async () => unwrap<MeResponse>(await api.me.$get()),
    staleTime: 30_000,
  })

  const me = query.data
  return {
    loading: query.isLoading,
    actor: me?.actor ?? null,
    authMode: me?.authMode ?? 'none',
    accountsEnabled: me?.authMode === 'accounts',
    needsSignIn: me?.authMode === 'accounts' && !me.actor,
    refetch: query.refetch,
  }
}
