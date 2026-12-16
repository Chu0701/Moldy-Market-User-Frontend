import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { ConfirmProvider } from '@/components/confirmation/ConfirmProvider'
import { ToastProvider } from '@/components/feedback/ToastProvider'
import { serializeStructuredAssessment } from '@/features/appraiser/utils/conditionChecklist'
import i18n from '@/i18n'
import { clearAccessToken, setAccessToken } from '@/lib/tokenStorage'
import {
  acceptAppraisalReport,
  cancelAppraisalAssignment,
  createAppraisalReview,
  getAppraisalAssignment,
  getAppraisalReportHistory,
  getAppraisalRequest,
  getAssignmentReview,
  rejectAppraisalReport,
} from '@/services/appraisal/appraisalService'
import { getMe } from '@/services/users/userService'
import { SellerAppraisalAssignmentPage } from './SellerAppraisalAssignmentPage'

vi.mock('@/services/users/userService', () => ({ getMe: vi.fn() }))
vi.mock('@/services/appraisal/appraisalService', () => ({
  getAppraisalAssignment: vi.fn(),
  getAppraisalRequest: vi.fn(),
  getAppraisalReportHistory: vi.fn(),
  getAssignmentReview: vi.fn(),
  acceptAppraisalReport: vi.fn(),
  rejectAppraisalReport: vi.fn(),
  cancelAppraisalAssignment: vi.fn(),
  createAppraisalReview: vi.fn(),
}))

const sellerUser = { id: 'seller-1', fullName: 'Chủ Shop Test', roles: ['SELLER'], permissions: [] }

const baseAssignment = {
  id: 'asg-101',
  appraisalRequestId: 'req-202',
  status: 'IN_PROGRESS',
  sourceType: 'DIRECT_CLAIM',
  expectedPrice: 13444444,
  assignedAt: '2026-12-06T09:00:00Z',
  requestDeadline: '2099-12-09T09:00:00Z',
  listingTitle: 'iPhone 16 Pro Max 256 GB',
  appraiserProfileId: 'app-1',
  appraiserName: 'Nguyễn Minh Quân',
  appraiserRating: 4.9,
  appraiserReviewCount: 18,
  appraiserCompletedCount: 28,
  appraiserSpecialties: ['Điện thoại', 'Laptop'],
  conversationId: 'conv-88',
  latestReportStatus: 'SUBMITTED',
  latestAssessedValue: 134444444,
  rejectionCount: 0,
}

const baseRequest = {
  id: 'req-202',
  status: 'IN_PROGRESS',
  expectedPrice: 13444444,
  deadline: '2099-12-09T09:00:00Z',
  listing: {
    id: 'prod-1',
    title: 'iPhone 16 Pro Max 256 GB',
    pendingAppraisal: true,
    expectedPrice: 13444444,
    categoryName: 'Điện thoại',
    referencePrice: 15000000,
    condition: 'LIKE_NEW',
    description: 'Máy nguyên bản, đầy đủ hộp.',
    media: [],
  },
}

const submittedReport = {
  id: 'rep-1',
  status: 'SUBMITTED',
  revisionNumber: 1,
  assessedValue: 134444444,
  description:
    'Ngoại hình còn đẹp, hoạt động ổn định nhưng mức giá đề xuất cần người bán xác nhận lại.\n\n[EVIDENCE_LABELS]\n1. Mặt trước',
  conditionAssessment: serializeStructuredAssessment({
    outcome: 'PROPOSE_PRICE',
    checklist: { exterior: { rating: 'GOOD', note: 'Không trầy xước' } },
    rationales: ['marketComparable'],
    extraNotes: 'Pin đo thực tế 92%',
  }),
  submittedAt: '2026-12-07T08:00:00Z',
  media: [
    {
      id: 'media-1',
      mediaType: 'IMAGE',
      fileName: 'front-photo.jpg',
      viewUrl: 'https://cdn.example.com/front-photo.jpg',
    },
  ],
  imageUrls: [],
  documentUrls: [],
}

let queryClient

function renderPage() {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <ConfirmProvider>
          <MemoryRouter initialEntries={['/appraisals/assignments/asg-101']}>
            <Routes>
              <Route
                path="/appraisals/assignments/:assignmentId"
                element={<SellerAppraisalAssignmentPage />}
              />
            </Routes>
          </MemoryRouter>
        </ConfirmProvider>
      </ToastProvider>
    </QueryClientProvider>,
  )
}

beforeEach(async () => {
  setAccessToken('seller-token')
  vi.mocked(getMe).mockReset().mockResolvedValue(sellerUser)
  vi.mocked(getAppraisalAssignment).mockReset().mockResolvedValue(baseAssignment)
  vi.mocked(getAppraisalRequest).mockReset().mockResolvedValue(baseRequest)
  vi.mocked(getAppraisalReportHistory).mockReset().mockResolvedValue([submittedReport])
  vi.mocked(getAssignmentReview).mockReset().mockRejectedValue({ status: 404 })
  vi.mocked(acceptAppraisalReport)
    .mockReset()
    .mockResolvedValue({ ...submittedReport, status: 'ACCEPTED' })
  vi.mocked(rejectAppraisalReport)
    .mockReset()
    .mockResolvedValue({ ...submittedReport, status: 'REJECTED' })
  vi.mocked(cancelAppraisalAssignment).mockReset().mockResolvedValue({})
  vi.mocked(createAppraisalReview).mockReset().mockResolvedValue({})
  await i18n.changeLanguage('vi')
})

afterEach(() => {
  clearAccessToken()
  queryClient?.clear()
})

describe('SellerAppraisalAssignmentPage', () => {
  test('renders unified AWAITING_REVIEW header status, structured report, price comparison, and clickable evidence gallery', async () => {
    const user = userEvent.setup()
    renderPage()

    const heading = await screen.findByRole('heading', {
      level: 1,
      name: 'iPhone 16 Pro Max 256 GB',
    })
    const header = heading.closest('header')
    expect(within(header).getByText('Chờ bạn xem xét')).toBeInTheDocument()
    expect(within(header).queryByText('Đang thẩm định')).not.toBeInTheDocument()

    expect(screen.getByText('+900%')).toBeInTheDocument()
    expect(screen.getAllByText(/13\.444\.444/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/134\.444\.444/).length).toBeGreaterThanOrEqual(1)
    expect(screen.getByRole('alert')).toBeInTheDocument()

    expect(screen.getByText('Nguyễn Minh Quân')).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: new RegExp(i18n.t('sellerAppraisals.messageAppraiser')) }),
    ).toHaveAttribute('href', '/chat/conv-88')

    expect(screen.getByText('Không trầy xước')).toBeInTheDocument()
    expect(screen.getByText('Pin đo thực tế 92%')).toBeInTheDocument()

    const evidenceImg = screen.getByRole('img', { name: 'Mặt trước' })
    expect(evidenceImg).toHaveAttribute('src', 'https://cdn.example.com/front-photo.jpg')

    const zoomButton = screen.getByRole('button', {
      name: i18n.t('appraiser.evidence.zoomLabel', { label: 'Mặt trước' }),
    })
    await user.click(zoomButton)
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
  })

  test('requires confirmation dialog showing old-to-new price before accepting and publishing', async () => {
    const user = userEvent.setup()
    renderPage()

    const acceptBtn = await screen.findByRole('button', { name: /Đồng ý và đăng với giá/i })
    await user.click(acceptBtn)

    const dialog = await screen.findByRole('alertdialog')
    expect(within(dialog).getByText(/13\.444\.444/)).toBeInTheDocument()
    expect(within(dialog).getAllByText(/134\.444\.444/).length).toBeGreaterThanOrEqual(1)
    expect(within(dialog).getByText(/\+900%/)).toBeInTheDocument()
    expect(acceptAppraisalReport).not.toHaveBeenCalled()

    const confirmBtn = within(dialog).getByRole('button', { name: /Đồng ý và đăng với giá/i })
    await user.click(confirmBtn)

    await waitFor(() => {
      expect(acceptAppraisalReport).toHaveBeenCalledTimes(1)
    })
    expect(JSON.stringify(vi.mocked(acceptAppraisalReport).mock.calls[0])).toContain('rep-1')
  })

  test('opens reject confirmation dialog with required reason and calls rejectAppraisalReport', async () => {
    const user = userEvent.setup()
    renderPage()

    const declineBtn = await screen.findByRole('button', {
      name: i18n.t('sellerAppraisals.declinePrice'),
    })
    await user.click(declineBtn)

    const dialog = await screen.findByRole('alertdialog')
    const reasonField = within(dialog).getByLabelText(i18n.t('sellerAppraisals.rejectionReason'))
    await user.type(reasonField, 'Giá đề xuất chênh lệch quá lớn so với giá gốc của shop.')

    const confirmRejectBtn = within(dialog).getByRole('button', {
      name: i18n.t('sellerAppraisals.rejectAndRequeue'),
    })
    await user.click(confirmRejectBtn)

    await waitFor(() => {
      expect(rejectAppraisalReport).toHaveBeenCalledTimes(1)
    })
    const serializedArgs = JSON.stringify(vi.mocked(rejectAppraisalReport).mock.calls[0])
    expect(serializedArgs).toContain('rep-1')
    expect(serializedArgs).toContain('Giá đề xuất chênh lệch quá lớn so với giá gốc của shop.')
  })
})
