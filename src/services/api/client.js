import axios from 'axios'

import { ApiError } from '@/services/api/ApiError'
import { getAccessToken } from '@/lib/tokenStorage'

const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim() ?? ''
const isDevelopment = import.meta.env.DEV

if (!configuredApiBaseUrl && !isDevelopment) {
  throw new Error('VITE_API_BASE_URL must be set to the backend origin in production builds')
}

if (
  configuredApiBaseUrl &&
  !(isDevelopment ? /^https?:\/\//i : /^https:\/\//i).test(configuredApiBaseUrl)
) {
  throw new Error('VITE_API_BASE_URL must be an HTTPS backend origin for production builds')
}

// API paths already include /api or /api/v1, so configure only the backend origin.
const apiBaseUrl = configuredApiBaseUrl.replace(/\/+$/, '')

export const apiClient = axios.create({
  // In development, Vite proxies these paths. Production must target the backend explicitly.
  baseURL: apiBaseUrl,
  timeout: 15_000,
  headers: { Accept: 'application/json' },
})

apiClient.interceptors.request.use((config) => {
  if (config.url?.startsWith('/api/v1/auth/')) return config

  const accessToken = getAccessToken()

  if (accessToken && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${accessToken}`)
  }

  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    // TanStack Query must still recognize requests cancelled through AbortSignal.
    if (axios.isCancel(error)) return Promise.reject(error)
    return Promise.reject(ApiError.from(error))
  },
)
