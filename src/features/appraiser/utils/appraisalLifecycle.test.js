import { describe, expect, test } from 'vitest'

import {
  computePriceDelta,
  formatCountdown,
  formatShortCode,
  formatVndInput,
  getLifecycleStepIndex,
  parseVndInput,
  resolveEffectiveStatus,
  toSafeHttpUrl,
} from './appraisalLifecycle'

describe('appraisalLifecycle', () => {
  test('toSafeHttpUrl accepts http(s) and relative API paths while rejecting dangerous schemes', () => {
    expect(toSafeHttpUrl('https://cdn.example.com/a.jpg')).toBe('https://cdn.example.com/a.jpg')
    expect(toSafeHttpUrl('http://localhost:8080/api/v1/files/1/view')).toBe(
      'http://localhost:8080/api/v1/files/1/view',
    )
    expect(toSafeHttpUrl('/api/v1/files/1/view')).toBe('/api/v1/files/1/view')
    expect(toSafeHttpUrl('javascript:alert(1)')).toBeNull()
    expect(toSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBeNull()
    expect(toSafeHttpUrl('vbscript:msgbox(1)')).toBeNull()
    expect(toSafeHttpUrl('//evil.example.com/x.png')).toBeNull()
    expect(toSafeHttpUrl('')).toBeNull()
  })

  test('resolveEffectiveStatus reconciles assignment and report status without contradiction', () => {
    expect(
      resolveEffectiveStatus({
        requestStatus: 'IN_PROGRESS',
        assignmentStatus: 'IN_PROGRESS',
        latestReportStatus: 'SUBMITTED',
      }),
    ).toBe('AWAITING_REVIEW')
    expect(
      resolveEffectiveStatus({
        requestStatus: 'IN_PROGRESS',
        assignmentStatus: 'IN_PROGRESS',
        latestReportStatus: 'REJECTED',
      }),
    ).toBe('REVISION_REQUESTED')
    expect(
      resolveEffectiveStatus({
        requestStatus: 'COMPLETED',
        assignmentStatus: 'COMPLETED',
        latestReportStatus: 'ACCEPTED',
      }),
    ).toBe('COMPLETED')
    expect(resolveEffectiveStatus({ requestStatus: 'OPEN' })).toBe('OPEN')
    expect(getLifecycleStepIndex('AWAITING_REVIEW')).toBe(3)
    expect(getLifecycleStepIndex('CANCELLED')).toBe(-1)
  })

  test('computePriceDelta flags 10x extra-zero outlier as extreme', () => {
    const normal = computePriceDelta(16_000_000, 15_500_000)
    expect(normal).toMatchObject({ direction: 'down', severity: 'normal', roundedPercent: -3 })

    const warning = computePriceDelta(10_000_000, 16_000_000)
    expect(warning).toMatchObject({ direction: 'up', severity: 'warning', roundedPercent: 60 })

    const extreme = computePriceDelta(13_444_444, 134_444_444)
    expect(extreme).toMatchObject({ direction: 'up', severity: 'extreme', roundedPercent: 900 })
  })

  test('formatVndInput and parseVndInput round-trip dot-separated amounts', () => {
    expect(formatVndInput('13444444')).toBe('13.444.444')
    expect(formatVndInput('0012500000abc')).toBe('12.500.000')
    expect(formatVndInput('')).toBe('')
    expect(parseVndInput('13.444.444')).toBe(13444444)
    expect(parseVndInput('')).toBe(0)
  })

  test('formatShortCode and formatCountdown produce clean labels', () => {
    expect(formatShortCode('a4f21b9c-1234-4000-8000-000000000000')).toBe('#A4F21B')
    const t = (key, vars) => `${key}:${JSON.stringify(vars ?? {})}`
    const now = new Date('2026-12-07T00:00:00Z').getTime()
    expect(formatCountdown('2026-12-08T04:00:00Z', now, t)).toBe(
      'appraiser.countdown.daysHours:{"days":1,"hours":4}',
    )
    expect(formatCountdown('2026-12-06T23:00:00Z', now, t)).toBe('appraiser.countdown.expired:{}')
  })
})
