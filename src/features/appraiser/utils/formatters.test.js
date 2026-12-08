import { expect, test } from 'vitest'

import { formatVnd } from './formatters'

test('shows the exact approval price without padding whole đồng amounts', () => {
  expect(formatVnd(17_499_999.93, 'vi', 2)).toBe('17.499.999,93\u00a0₫')
  expect(formatVnd(1_750_000, 'vi', 2)).toBe('1.750.000\u00a0₫')
})
