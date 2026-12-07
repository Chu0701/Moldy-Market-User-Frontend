import { afterEach, expect, test, vi } from 'vitest'

import { normalizeFileUrl } from './fileUrl'

afterEach(() => vi.unstubAllEnvs())

const backend = 'https://api.example.test'

test('resolves relative API paths with and without a leading slash', () => {
  vi.stubEnv('VITE_API_BASE_URL', backend)
  expect(normalizeFileUrl('/api/v1/files/123/view')).toBe(`${backend}/api/v1/files/123/view`)
  expect(normalizeFileUrl('api/v1/files/123/view')).toBe(`${backend}/api/v1/files/123/view`)
})

test('preserves absolute S3 signatures, backend URLs, query strings, and encoded paths exactly', () => {
  vi.stubEnv('VITE_API_BASE_URL', backend)
  const signed =
    'https://bucket.s3.ap-south-1.amazonaws.com/a%2Fb?X-Amz-Signature=abc&X-Amz-Date=20261202'
  expect(normalizeFileUrl(signed)).toBe(signed)
  expect(normalizeFileUrl('https://api.example.test/api/v1/files/123/view?download=1')).toBe(
    'https://api.example.test/api/v1/files/123/view?download=1',
  )
  expect(normalizeFileUrl('/api/v1/files/a%2Fb/view?name=a%20b')).toBe(
    `${backend}/api/v1/files/a%2Fb/view?name=a%20b`,
  )
})

test.each([
  'http://images.example.test/avatar.png',
  'https://example-presigned-s3-url.test/avatar.png?signature=abc',
])('preserves absolute HTTP(S) avatar URLs exactly: %s', (url) => {
  vi.stubEnv('VITE_API_BASE_URL', backend)
  expect(normalizeFileUrl(url)).toBe(url)
})

test.each([null, undefined, ''])('returns empty values safely (%s)', (value) => {
  vi.stubEnv('VITE_API_BASE_URL', backend)
  expect(normalizeFileUrl(value)).toBe(value)
})

test('rejects non-HTTP remote file schemes and ambiguous paths', () => {
  vi.stubEnv('VITE_API_BASE_URL', backend)
  expect(normalizeFileUrl('blob:http://localhost/abc')).toBeUndefined()
  expect(normalizeFileUrl('data:image/png;base64,AAAA')).toBeUndefined()
  expect(normalizeFileUrl('//other.example.test/photo.png')).toBeUndefined()
})

test.each([`${backend}/`, backend])('supports an API base URL ending in slash: %s', (base) => {
  vi.stubEnv('VITE_API_BASE_URL', base)
  expect(normalizeFileUrl('/api/v1/files/123/view')).toBe(`${backend}/api/v1/files/123/view`)
})

test('normalizes leading and trailing slashes across the backend base and file path', () => {
  vi.stubEnv('VITE_API_BASE_URL', `${backend}///`)
  expect(normalizeFileUrl('/api/v1/files/123/view/')).toBe(`${backend}/api/v1/files/123/view/`)
})

test('leaves relative paths unchanged when no API base URL is configured', () => {
  vi.stubEnv('VITE_API_BASE_URL', '')
  expect(normalizeFileUrl('/api/v1/files/123/view')).toBe('/api/v1/files/123/view')
})
