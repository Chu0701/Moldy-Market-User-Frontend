import { afterEach, expect, test, vi } from 'vitest'

import { clearAccessToken, setAccessToken } from '@/lib/tokenStorage'
import { apiClient } from '@/services/api/client'
import { changePassword, getMe, updateMyProfile } from './userService'

const originalAdapter = apiClient.defaults.adapter

afterEach(() => {
  apiClient.defaults.adapter = originalAdapter
  clearAccessToken()
})

test('sends the stored access token and unwraps the current user profile', async () => {
  setAccessToken('test-access-token')
  const profile = {
    id: 'test-user',
    email: 'chu@example.com',
    fullName: 'Test User',
    roles: ['USER'],
  }
  const { signal } = new AbortController()
  const adapter = vi.fn(async (config) => ({
    status: 200,
    data: { success: true, code: 'SUCCESS', data: profile },
    headers: {},
    config,
  }))
  apiClient.defaults.adapter = adapter

  const result = await getMe({ signal })

  expect(adapter).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ url: '/api/v1/users/me', method: 'get', signal }),
  )
  expect(adapter.mock.calls[0][0].headers.get('Authorization')).toBe('Bearer test-access-token')
  expect(result).toEqual(profile)
})

test.each([
  { fields: { phone: '0912345678' }, expected: { phone: '0912345678' } },
  { fields: { phone: undefined }, expected: {} },
  {
    fields: {
      avatarFileId: '7a081207-50c5-4b65-af44-b0e595663bc1',
      avatarUrl: 'https://s3.test/avatar?X-Amz-Signature=temporary',
      address: '123 Main St',
    },
    expected: { avatarFileId: '7a081207-50c5-4b65-af44-b0e595663bc1', address: '123 Main St' },
  },
  {
    fields: { avatarUrl: 'https://example.test/avatar.png' },
    expected: { avatarUrl: 'https://example.test/avatar.png' },
  },
  { fields: { address: '' }, expected: { address: '' } },
])('sends only editable profile fields for $fields', async ({ fields, expected }) => {
  const expectedBody = { fullName: 'New Name', ...expected }
  const updatedProfile = { id: 'test-user', ...expectedBody }
  const adapter = vi.fn(async (config) => ({
    status: 200,
    data: { success: true, code: 'SUCCESS', data: updatedProfile },
    headers: {},
    config,
  }))
  apiClient.defaults.adapter = adapter

  await expect(
    updateMyProfile({
      fullName: 'New Name',
      ...fields,
      roles: ['ADMIN'],
      email: 'ignored@example.test',
    }),
  ).resolves.toEqual(updatedProfile)

  expect(adapter).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ url: '/api/v1/users/me', method: 'put' }),
  )
  expect(JSON.parse(adapter.mock.calls[0][0].data)).toEqual(expectedBody)
})

test('sends only the two password fields and accepts a null response payload', async () => {
  setAccessToken('test-access-token')
  const passwords = { currentPassword: ' old password ', newPassword: ' new password ' }
  const adapter = vi.fn(async (config) => ({
    status: 200,
    data: { success: true, code: 'SUCCESS', data: null },
    headers: {},
    config,
  }))
  apiClient.defaults.adapter = adapter

  await expect(
    changePassword({ ...passwords, confirmPassword: passwords.newPassword }),
  ).resolves.toBeUndefined()

  expect(adapter).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ url: '/api/v1/users/me/password', method: 'put' }),
  )
  const [config] = adapter.mock.calls[0]
  expect(config.headers.get('Authorization')).toBe('Bearer test-access-token')
  expect(JSON.parse(config.data)).toEqual(passwords)
})

test('skips the stored access token on auth requests', async () => {
  setAccessToken('test-access-token')
  const response = await apiClient.post('/api/v1/auth/login', null, {
    adapter: async (config) => ({ status: 200, data: {}, headers: {}, config }),
  })

  expect(response.config.headers.has('Authorization')).toBe(false)
})
