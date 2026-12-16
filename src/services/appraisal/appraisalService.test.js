import { beforeEach, describe, expect, test, vi } from 'vitest'

import { apiClient } from '@/services/api/client'
import {
  applyToAppraisalRequest,
  acceptAppraisalReport,
  acceptAppraisalInvitationFee,
  cancelAppraisalInvitation,
  createAppraisalRequest,
  createAppraisalInvitation,
  proposeAppraisalInvitationFee,
  getMyAppraisalRequests,
  getRequestApplications,
  rejectAppraisalReport,
  rejectAppraisalInvitationFee,
  getAppraiserReviews,
  selectAppraiserForRequest,
} from '@/services/appraisal/appraisalService'

vi.mock('@/services/api/client', () => ({
  apiClient: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}))

const envelope = (data) => ({ data: { success: true, code: 'SUCCESS', message: 'OK', data } })

describe('appraisal API service', () => {
  beforeEach(() => vi.clearAllMocks())

  test('creates a seller request with the documented DTO', async () => {
    const payload = {
      listingId: 'listing-id',
      description: 'Please assess this item.',
      expectedPrice: 1200,
      deadline: '2027-01-01T00:00:00Z',
    }
    apiClient.post.mockResolvedValue(envelope({ id: 'request-id', status: 'OPEN' }))
    await expect(createAppraisalRequest(payload)).resolves.toEqual({
      id: 'request-id',
      status: 'OPEN',
    })
    expect(apiClient.post).toHaveBeenCalledWith('/api/v1/appraisal-requests', payload)
  })

  test('maps Spring request pages from zero-based response numbering', async () => {
    apiClient.get.mockResolvedValue(
      envelope({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 0, last: true }),
    )
    await expect(getMyAppraisalRequests({ page: 1 })).resolves.toMatchObject({
      items: [],
      page: 1,
      size: 20,
      totalElements: 0,
      totalPages: 0,
      hasNext: false,
    })
    expect(apiClient.get).toHaveBeenCalledWith('/api/v1/appraisal-requests/my-requests', {
      params: { page: 1, size: 20 },
      signal: undefined,
    })
  })

  test('passes request ID and paging to the seller applications endpoint', async () => {
    apiClient.get.mockResolvedValue(
      envelope({ content: [], number: 1, size: 20, totalElements: 20, totalPages: 2, last: true }),
    )
    const result = await getRequestApplications({ requestId: 'request-id', page: 2 })
    expect(result.page).toBe(2)
    expect(result.hasNext).toBe(false)
    expect(apiClient.get).toHaveBeenCalledWith(
      '/api/v1/appraisal-requests/request-id/applications',
      { params: { page: 2, size: 20 }, signal: undefined },
    )
  })

  test('uses the documented selection query and application body', async () => {
    apiClient.post.mockResolvedValue(envelope({ id: 'assignment-id' }))
    await selectAppraiserForRequest({ requestId: 'request-id', applicationId: 'application-id' })
    expect(apiClient.post).toHaveBeenCalledWith(
      '/api/v1/appraisal-assignments/select-appraiser',
      { applicationId: 'application-id' },
      { params: { requestId: 'request-id' } },
    )
  })

  test('accepts reports without a body and sends a rejection reason in JSON', async () => {
    apiClient.patch.mockResolvedValue(envelope({ id: 'report-id' }))
    await acceptAppraisalReport({ reportId: 'report-id' })
    await rejectAppraisalReport({
      reportId: 'report-id',
      rejectionReason: 'Please add more market comparisons.',
    })
    expect(apiClient.patch).toHaveBeenNthCalledWith(1, '/api/v1/appraisal-reports/report-id/accept')
    expect(apiClient.patch).toHaveBeenNthCalledWith(
      2,
      '/api/v1/appraisal-reports/report-id/reject',
      { rejectionReason: 'Please add more market comparisons.' },
    )
  })

  test('creates an invitation with the supported recipient, fee and message fields', async () => {
    apiClient.post.mockResolvedValue(envelope({ id: 'invitation-1', status: 'PENDING' }))
    await createAppraisalInvitation({
      requestId: 'request-1',
      payload: {
        appraiserId: 'user-1',
        proposedFee: 9000,
        message: 'Please appraise this item.',
        deadline: '2027-01-02T00:00:00Z',
      },
    })
    expect(apiClient.post).toHaveBeenCalledWith(
      '/api/v1/appraisal-requests/request-1/invitations',
      {
        appraiserId: 'user-1',
        proposedFee: 9000,
        message: 'Please appraise this item.',
        deadline: '2027-01-02T00:00:00Z',
      },
    )
  })

  test('proposes a fee without calling accept or creating an assignment', async () => {
    apiClient.patch.mockResolvedValue(envelope(null))
    await proposeAppraisalInvitationFee({ invitationId: 'invite-1', proposedFee: 125000 })
    expect(apiClient.patch).toHaveBeenCalledExactlyOnceWith(
      '/api/v1/appraisal-invitations/invite-1/propose-fee',
      { proposedFee: 125000 },
    )
    expect(apiClient.post).not.toHaveBeenCalled()
  })

  test.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid proposed fees before sending an application: %s',
    async (proposedFee) => {
      await expect(
        applyToAppraisalRequest({ requestId: 'request-1', payload: { proposedFee } }),
      ).rejects.toThrow('proposedFee must be a positive number')
      expect(apiClient.post).not.toHaveBeenCalled()
    },
  )

  test('accepts the positive decimal proposed fee allowed by the contract', async () => {
    apiClient.post.mockResolvedValue(envelope({ id: 'application-1' }))
    await applyToAppraisalRequest({
      requestId: 'request-1',
      payload: { proposedFee: 12.5 },
    })
    expect(apiClient.post).toHaveBeenCalledWith(
      '/api/v1/appraisal-requests/request-1/applications',
      { proposedFee: 12.5 },
    )
  })

  test.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'rejects invalid proposed fees before sending a fee proposal: %s',
    async (proposedFee) => {
      await expect(
        proposeAppraisalInvitationFee({ invitationId: 'invite-1', proposedFee }),
      ).rejects.toThrow('proposedFee must be a positive number')
      expect(apiClient.patch).not.toHaveBeenCalled()
    },
  )

  test('seller accept-fee and reject-fee use their documented bodyless PATCH routes', async () => {
    apiClient.patch.mockResolvedValue(envelope(null))
    await expect(acceptAppraisalInvitationFee({ invitationId: 'invite-1' })).resolves.toBeNull()
    await expect(rejectAppraisalInvitationFee({ invitationId: 'invite-2' })).resolves.toBeNull()
    expect(apiClient.patch).toHaveBeenNthCalledWith(
      1,
      '/api/v1/appraisal-invitations/invite-1/accept-fee',
    )
    expect(apiClient.patch).toHaveBeenNthCalledWith(
      2,
      '/api/v1/appraisal-invitations/invite-2/reject-fee',
    )
  })

  test.each(['PENDING', 'FEE_PROPOSED'])(
    'cancels an invitation in %s state via cancel',
    async () => {
      apiClient.patch.mockResolvedValue(envelope(null))
      await cancelAppraisalInvitation({ invitationId: 'invite-1' })
      expect(apiClient.patch).toHaveBeenCalledExactlyOnceWith(
        '/api/v1/appraisal-invitations/invite-1/cancel',
      )
    },
  )

  test('uses appraiser User ID for review listing route', async () => {
    apiClient.get.mockResolvedValue(
      envelope({ content: [], number: 0, size: 20, totalElements: 0, totalPages: 0, last: true }),
    )
    await getAppraiserReviews({ appraiserUserId: 'user-1' })
    expect(apiClient.get).toHaveBeenCalledWith('/api/v1/appraisal-reviews/appraisers/user-1', {
      params: { page: 1, size: 20 },
      signal: undefined,
    })
  })
})
