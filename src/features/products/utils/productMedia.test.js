import { afterEach, expect, test, vi } from 'vitest'

import { getProductMediaUrls } from './productMedia'

afterEach(() => vi.unstubAllEnvs())

test('prefers backend media view URLs over legacy images', () => {
  expect(
    getProductMediaUrls({
      media: [{ id: 'media-id', viewUrl: 'https://signed.example/view?sig=1' }],
      images: ['https://legacy.example/image.jpg'],
    }),
  ).toEqual(['https://signed.example/view?sig=1'])
})

test('falls back to legacy image URLs when media is empty or unavailable', () => {
  expect(getProductMediaUrls({ media: [], images: ['https://legacy.example/image.jpg'] })).toEqual([
    'https://legacy.example/image.jpg',
  ])
  expect(getProductMediaUrls({ images: ['https://legacy.example/image.jpg'] })).toEqual([
    'https://legacy.example/image.jpg',
  ])
})

test('resolves backend-relative media and legacy image URLs to the API host', () => {
  vi.stubEnv('VITE_API_BASE_URL', 'https://backend.example.test/')
  expect(
    getProductMediaUrls({
      media: [{ viewUrl: '/api/v1/files/file-1/view?size=large' }],
      images: ['/api/v1/files/legacy/view'],
    }),
  ).toEqual(['https://backend.example.test/api/v1/files/file-1/view?size=large'])
})
