/** Convert backend-relative file URLs to absolute URLs while preserving external URLs. */
export function normalizeFileUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return value

  const url = value.trim()
  if (/^(?:blob:|data:)/i.test(url)) return value

  try {
    // Absolute URLs (including signed S3 URLs) must remain byte-for-byte unchanged.
    if (/^[a-z][a-z\d+.-]*:/i.test(url) || url.startsWith('//')) return value
  } catch {
    return value
  }

  const baseUrl = import.meta.env.VITE_API_BASE_URL
  if (typeof baseUrl !== 'string' || !baseUrl.trim()) return value

  try {
    const base = new URL(baseUrl)
    if (!['http:', 'https:'].includes(base.protocol)) return value
    // API paths are rooted at the backend host; normalize both /api/... and api/...
    // without adding another API prefix or changing any query/encoded path content.
    const path = url.startsWith('/') ? url : `/${url}`
    return new URL(path, base.origin).toString()
  } catch {
    return value
  }
}
