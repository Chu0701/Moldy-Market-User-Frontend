import { normalizeFileUrl } from '@/services/files/fileUrl'

export const LIFECYCLE_STEPS = ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_REVIEW', 'COMPLETED']

/**
 * Only permit http(s) URLs or same-host API relative paths; block javascript:, data:, vbscript:, etc.
 * @param {unknown} value
 * @returns {string | null}
 */
export function toSafeHttpUrl(value) {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed) return null

  if (trimmed.startsWith('//')) return null
  if (trimmed.startsWith('/')) {
    const normalized = normalizeFileUrl(trimmed)
    if (typeof normalized !== 'string' || !normalized.trim()) return null
    if (normalized.startsWith('/')) return normalized
    try {
      const parsed = new URL(normalized)
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? normalized : null
    } catch {
      return null
    }
  }

  if (/^[a-z][a-z\d+.-]*:/i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed)
      return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? trimmed : null
    } catch {
      return null
    }
  }

  const normalized = normalizeFileUrl(trimmed)
  if (typeof normalized !== 'string' || !normalized.trim()) return null
  if (normalized.startsWith('/') && !normalized.startsWith('//')) return normalized
  try {
    const parsed = new URL(normalized)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? normalized : null
  } catch {
    return null
  }
}

/**
 * Derive one non-contradictory lifecycle stage across request, assignment, and latest report.
 * @param {{ requestStatus?: string | null, assignmentStatus?: string | null, latestReportStatus?: string | null }} state
 */
export function resolveEffectiveStatus({
  requestStatus,
  assignmentStatus,
  latestReportStatus,
} = {}) {
  if (
    assignmentStatus === 'COMPLETED' ||
    requestStatus === 'COMPLETED' ||
    latestReportStatus === 'ACCEPTED'
  ) {
    return 'COMPLETED'
  }
  if (assignmentStatus === 'CANCELLED' || requestStatus === 'CANCELLED') {
    return 'CANCELLED'
  }
  if (requestStatus === 'EXPIRED') {
    return 'EXPIRED'
  }
  if (assignmentStatus === 'IN_PROGRESS' && latestReportStatus === 'SUBMITTED') {
    return 'AWAITING_REVIEW'
  }
  if (assignmentStatus === 'IN_PROGRESS' && latestReportStatus === 'REJECTED') {
    return 'REVISION_REQUESTED'
  }
  if (assignmentStatus === 'IN_PROGRESS' || requestStatus === 'IN_PROGRESS') {
    return 'IN_PROGRESS'
  }
  if (assignmentStatus === 'ASSIGNED' || requestStatus === 'ASSIGNED') {
    return 'ASSIGNED'
  }
  return 'OPEN'
}

/** @param {string} effectiveStatus */
export function getLifecycleStepIndex(effectiveStatus) {
  switch (effectiveStatus) {
    case 'OPEN':
      return 0
    case 'ASSIGNED':
      return 1
    case 'IN_PROGRESS':
    case 'REVISION_REQUESTED':
      return 2
    case 'AWAITING_REVIEW':
      return 3
    case 'COMPLETED':
      return 4
    default:
      return -1
  }
}

/**
 * Compute price difference and anomaly severity between shop's price and proposed price.
 * @param {number | string | null | undefined} originalPrice
 * @param {number | string | null | undefined} proposedPrice
 */
export function computePriceDelta(originalPrice, proposedPrice) {
  const original = Number(originalPrice)
  const proposed = Number(proposedPrice)
  if (!Number.isFinite(original) || !Number.isFinite(proposed) || original <= 0 || proposed <= 0) {
    return null
  }
  const diff = proposed - original
  const percent = (diff / original) * 100
  const roundedPercent = Math.round(percent)
  const direction = diff > 0 ? 'up' : diff < 0 ? 'down' : 'same'
  const severity =
    percent >= 200 || percent <= -70 ? 'extreme' : Math.abs(percent) >= 50 ? 'warning' : 'normal'

  return { diff, percent, roundedPercent, direction, severity }
}

/** Format digits into dot-separated VND input string (e.g. "13444444" -> "13.444.444"). */
export function formatVndInput(raw) {
  const digits = String(raw ?? '')
    .replace(/\D+/g, '')
    .replace(/^0+(?=\d)/, '')
  if (!digits) return ''
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/** Parse dot-separated VND input string back to numeric value (0 when empty). */
export function parseVndInput(displayValue) {
  const digits = String(displayValue ?? '').replace(/\D+/g, '')
  if (!digits) return 0
  return Number(digits)
}

/** Format a UUID into a short human-readable reference code (e.g. "#A1B2C3"). */
export function formatShortCode(uuid) {
  if (typeof uuid !== 'string' || !uuid.trim()) return '—'
  const compact = uuid.replace(/-/g, '').trim()
  if (!compact) return '—'
  return `#${compact.slice(0, 6).toUpperCase()}`
}

/** Format a countdown string using i18n keys. */
export function formatCountdown(isoDate, nowMs, t) {
  if (!isoDate) return ''
  const target = new Date(isoDate).getTime()
  if (!Number.isFinite(target)) return ''
  const now = Number.isFinite(nowMs) && nowMs > 0 ? nowMs : Date.now()
  const diffMs = target - now
  if (diffMs <= 0) return t('appraiser.countdown.expired')

  const totalMinutes = Math.ceil(diffMs / 60_000)
  if (totalMinutes < 60) {
    return t('appraiser.countdown.minutes', { count: totalMinutes })
  }
  const totalHours = Math.floor(totalMinutes / 60)
  const remMinutes = totalMinutes % 60
  if (totalHours < 24) {
    return t('appraiser.countdown.hours', { count: totalHours, minutes: remMinutes })
  }
  const days = Math.floor(totalHours / 24)
  const hours = totalHours % 24
  return t('appraiser.countdown.daysHours', { days, hours })
}
