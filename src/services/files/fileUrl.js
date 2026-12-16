/** Validate remote media URLs without re-encoding signed HTTP(S) links. */
export function normalizeFileUrl(value) {
  if (value == null || value === '') return value
  if (typeof value !== 'string' || !value.trim()) return undefined

  const url = value.trim()
  if (
    url.startsWith('//') ||
    url.includes('\\') ||
    [...url].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)
  ) {
    return undefined
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(url)) {
    try {
      const parsed = new URL(url)
      return /^https?:\/\//i.test(url) && !parsed.username && !parsed.password ? url : undefined
    } catch {
      return undefined
    }
  }

  const baseUrl = import.meta.env.VITE_API_BASE_URL
  const path = url.startsWith('/') ? url : `/${url}`
  if (typeof baseUrl !== 'string' || !baseUrl.trim()) return path

  try {
    const base = new URL(baseUrl)
    if (!['http:', 'https:'].includes(base.protocol)) return undefined
    return new URL(path, base.origin).toString()
  } catch {
    return undefined
  }
}
