import { apiClient } from '@/services/api/client'
import { unwrap } from '@/services/api/unwrap'
import {
  announceSessionChange,
  getSessionRevision,
  setAccessToken,
  withSessionLock,
} from '@/lib/tokenStorage'

const authRequestConfig = {
  headers: { 'X-Moldy-Auth': '1' },
  withCredentials: true,
}

/**
 * @typedef {{
 *  userId: string,
 *  email: string,
 *  fullName: string,
 *  accessToken: string,
 *  tokenType: string
 * }} AccessTokenResponse
 */

/**
 * @param {{ email: string, password: string }} credentitials
 * @returns {Promise<AccessTokenResponse | undefined>}
 */
export async function login({ email, password }) {
  return withSessionLock(async () => {
    const response = await apiClient.post(
      '/api/v1/auth/login',
      { email, password },
      authRequestConfig,
    )
    const session = unwrap(response)
    announceSessionChange()
    return session
  })
}

/** @returns {Promise<AccessTokenResponse | undefined?} */
export async function refreshSession() {
  return withSessionLock(async () =>
    unwrap(await apiClient.post('/api/v1/auth/refresh', undefined, authRequestConfig)),
  )
}

export async function restoreSession() {
  const revision = getSessionRevision()
  try {
    const session = await refreshSession()
    if (getSessionRevision() === revision && session?.accessToken) {
      setAccessToken(session.accessToken)
    }
  } catch {
    // Anonymous users and expired sessions start signed out.
  }
}

export async function logout() {
  return withSessionLock(async () => {
    try {
      unwrap(await apiClient.post('/api/v1/auth/logout', undefined, authRequestConfig))
    } finally {
      announceSessionChange()
    }
  })
}

/**
 * @param {{ email: string, password: string, fullName: string, phone?: string }} account
 * @returns {Promise<{ userId: string, email: string, fullName: string, status: string }>}
 */
export async function registerAccount({ email, password, fullName, phone }) {
  const response = await apiClient.post('/api/v1/auth/register', {
    email,
    password,
    fullName,
    phone,
  })

  return unwrap(response)
}

/** @param {{ email: string, code: string }} verification */
export async function verifyEmail({ email, code }) {
  const response = await apiClient.post('/api/v1/auth/verify-email', {
    email,
    code,
  })
  unwrap(response)
}

/** @param {{ email: string }} account */
export async function resendVerification({ email }) {
  const response = await apiClient.post('/api/v1/auth/resend-verification', { email })

  unwrap(response)
}

/** @param {{ email: string }} account */
export async function forgotPassword({ email }) {
  const response = await apiClient.post('/api/v1/auth/forgot-password', { email })
  unwrap(response)
}

/** @param {{ email: string, code: string, newPassword: string }} payload */
export async function resetPassword({ email, code, newPassword }) {
  const response = await apiClient.post('/api/v1/auth/reset-password', {
    email,
    code,
    newPassword,
  })
  unwrap(response)
}
