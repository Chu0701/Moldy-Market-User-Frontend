import { describe, expect, test } from 'vitest'

import {
  appendEvidenceCaptions,
  createDefaultChecklist,
  extractEvidenceCaptions,
  parseStructuredAssessment,
  serializeStructuredAssessment,
} from './conditionChecklist'

describe('conditionChecklist', () => {
  test('serializes and parses structured checklist with rationales and notes', () => {
    const checklist = createDefaultChecklist()
    checklist.screen = { rating: 'FAIR', note: 'Xước nhẹ góc dưới' }
    checklist.battery = { rating: 'ISSUE', note: 'Pin còn 78%' }

    const serialized = serializeStructuredAssessment({
      outcome: 'PROPOSE_PRICE',
      checklist,
      rationales: ['batteryOrParts', 'marketComparable'],
      extraNotes: 'Máy nguyên bản, chưa qua sửa chữa.',
    })

    const parsed = parseStructuredAssessment(serialized)
    expect(parsed.isStructured).toBe(true)
    expect(parsed.outcome).toBe('PROPOSE_PRICE')
    expect(parsed.checklist.screen).toEqual({ rating: 'FAIR', note: 'Xước nhẹ góc dưới' })
    expect(parsed.checklist.battery).toEqual({ rating: 'ISSUE', note: 'Pin còn 78%' })
    expect(parsed.rationales).toEqual(['batteryOrParts', 'marketComparable'])
    expect(parsed.extraNotes).toBe('Máy nguyên bản, chưa qua sửa chữa.')
  })

  test('falls back cleanly for legacy free-text conditionAssessment', () => {
    const legacy = parseStructuredAssessment('Ngoại hình đẹp 98%, pin 89%.')
    expect(legacy).toEqual({ isStructured: false, raw: 'Ngoại hình đẹp 98%, pin 89%.' })
  })

  test('round-trips evidence captions cleanly inside description', () => {
    const withCaptions = appendEvidenceCaptions('Máy hoạt động ổn định, đủ phụ kiện.', [
      'Mặt trước',
      'Pin 87%',
      'Số IMEI',
    ])
    const extracted = extractEvidenceCaptions(withCaptions)
    expect(extracted.cleanDescription).toBe('Máy hoạt động ổn định, đủ phụ kiện.')
    expect(extracted.captions).toEqual(['Mặt trước', 'Pin 87%', 'Số IMEI'])
  })
})
