import { describe, expect, test } from 'vitest'

import { applicationSchema } from './appraiserSchemas'

const validApplication = {
  introduction: 'I can provide a careful appraisal for this item.',
  experienceDescription:
    'I have extensive experience evaluating this type of collectible and its condition.',
  proposedFee: '100000',
  estimatedCompletionHours: '24',
}

describe('applicationSchema proposed fee', () => {
  test.each(['0', '-1', 'NaN', 'Infinity'])('rejects invalid fee %s', (proposedFee) => {
    expect(applicationSchema.safeParse({ ...validApplication, proposedFee }).success).toBe(false)
  })

  test('accepts a positive fee including decimal values from the backend contract', () => {
    const result = applicationSchema.safeParse(validApplication)
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.proposedFee).toBe(100000)
    expect(applicationSchema.safeParse({ ...validApplication, proposedFee: '100.5' }).success).toBe(
      true,
    )
  })
})
