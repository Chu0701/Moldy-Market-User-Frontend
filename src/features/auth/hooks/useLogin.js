import { useQueryClient } from '@tanstack/react-query'
import { meQueryKey } from './useSession'
import { clearAccessToken, getAccessToken, setAccessToken } from '@/lib/tokenStorage'
import { login, logout } from '@/services/auth/authService'
import { getMe } from '@/services/users/userService'

export function useLogin() {
  const queryClient = useQueryClient()

  return async function signIn(credentitials) {
    const session = await login(credentitials)

    if (!session?.accessToken) {
      throw new Error('Login response is missing an access token')
    }

    await queryClient.cancelQueries()
    queryClient.clear()
    setAccessToken(session.accessToken)

    try {
      await queryClient.query({
        queryKey: meQueryKey,
        queryFn: ({ signal }) => getMe({ signal }),
        retry: false,
      })
    } catch (error) {
      if (getAccessToken() === session.accessToken) {
        clearAccessToken()
        await logout().catch(() => undefined)
      }
      queryClient.removeQueries({ queryKey: meQueryKey, exact: true })
      throw error
    }
  }
}
