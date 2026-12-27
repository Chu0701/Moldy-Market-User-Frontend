import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import { ConfirmProvider } from '@/components/confirmation/ConfirmProvider'
import { ToastProvider } from '@/components/feedback/ToastProvider'
import i18n from '@/i18n'
import { clearAccessToken, setAccessToken } from '@/lib/tokenStorage'
import {
  cancelAppraisalAssignment,
  getAppraisalAssignment,
  getAppraisalReportHistory,
  getAppraisalRequest,
  startAppraisalAssignment,
  submitAppraisalReport,
} from '@/services/appraisal/appraisalService'
import { uploadMediaFile } from '@/services/files/fileUploadService'
import { getMe } from '@/services/users/userService'
import { AppraiserAssignmentDetailPage } from './AppraiserAssignmentDetailPage'

vi.mock('@/services/users/userService', () => ({ getMe: vi.fn() }))
vi.mock('@/services/appraisal/appraisalService', () => ({
  getAppraisalAssignment: vi.fn(),
  getAppraisalRequest: vi.fn(),
  getAppraisalReportHistory: vi.fn(),
  startAppraisalAssignment: vi.fn(),
  cancelAppraisalAssignment: vi.fn(),
  submitAppraisalReport: vi.fn(),
}))
vi.mock('@/services/files/fileUploadService', () => ({ uploadMediaFile: vi.fn() }))

const appraiserUser = {
  id: 'appraiser-user-1',
  fullName: 'Nguyễn Minh Quân',
  roles: ['APPRAISER'],
  permissions: [],
}

const activeAssignment = {
  id: 'asg-201',
  appraisalRequestId: 'req-301',
  appraiserId: 'appraiser-user-1',
  status: 'IN_PROGRESS',
  sourceType: 'DIRECT_CLAIM',
  agreedFee: 250000,
  assignedAt: '2026-12-06T08:30:00Z',
  startedAt: '2026-12-06T09:15:00Z',
  requestDeadline: '2099-12-08T08:30:00Z',
  expectedPrice: 13444444,
  listingTitle: 'iPhone 16 Pro Max 256 GB',
  conversationId: 'conv-99',
  rejectionCount: 0,
}

const activeRequest = {
  id: 'req-301',
  status: 'IN_PROGRESS',
  expectedPrice: 13444444,
  deadline: '2099-12-08T08:30:00Z',
  listing: {
    id: 'prod-99',
    title: 'iPhone 16 Pro Max 256 GB',
    categoryName: 'Điện thoại',
    referencePrice: 15000000,
    condition: 'LIKE_NEW',
    description: 'Máy nguyên seal hộp phụ kiện.',
    media: [],
  },
}

let queryClient

function renderPage() {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const router = createMemoryRouter(
    [
      {
        path: '/appraiser/assignments/:assignmentId',
        element: <AppraiserAssignmentDetailPage />,
      },
      {
        path: '/appraiser/assignments',
        element: <div>Danh sách công việc thẩm định</div>,
      },
    ],
    { initialEntries: ['/appraiser/assignments/asg-201'] },
  )

  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <ConfirmProvider>
          <RouterProvider router={router} />
        </ConfirmProvider>
      </ToastProvider>
    </QueryClientProvider>,
  )
}

beforeEach(async () => {
  sessionStorage.clear()
  setAccessToken('appraiser-token')
  vi.mocked(getMe).mockReset().mockResolvedValue(appraiserUser)
  vi.mocked(getAppraisalAssignment).mockReset().mockResolvedValue(activeAssignment)
  vi.mocked(getAppraisalRequest).mockReset().mockResolvedValue(activeRequest)
  vi.mocked(getAppraisalReportHistory).mockReset().mockResolvedValue([])
  vi.mocked(startAppraisalAssignment).mockReset().mockResolvedValue(activeAssignment)
  vi.mocked(cancelAppraisalAssignment).mockReset().mockResolvedValue({})
  vi.mocked(submitAppraisalReport)
    .mockReset()
    .mockResolvedValue({ id: 'rep-99', status: 'SUBMITTED' })
  vi.mocked(uploadMediaFile).mockReset()
  await i18n.changeLanguage('vi')
})

afterEach(() => {
  sessionStorage.clear()
  clearAccessToken()
  queryClient?.clear()
})

describe('AppraiserAssignmentDetailPage', () => {
  test('renders dates without {{date}} placeholder, shows reference price and seller chat, and uses clean report labels', async () => {
    renderPage()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'iPhone 16 Pro Max 256 GB' }),
    ).toBeInTheDocument()
    const product = await screen.findByRole('region', {
      name: i18n.t('appraiser.assignmentDetail.steps.product'),
    })
    const label = await within(product).findByText('Giá tham chiếu hệ thống')
    expect(label.nextElementSibling).toHaveTextContent(/15\.000\.000/)
    expect(document.body.textContent).not.toContain('{{date}}')
    expect(screen.getByText(i18n.t('appraiser.assignmentDetail.assignedAt'))).toBeInTheDocument()

    expect(
      screen.getByRole('link', {
        name: new RegExp(i18n.t('appraiser.assignmentDetail.messageSeller')),
      }),
    ).toHaveAttribute('href', '/chat/conv-99')

    const summaryTextarea = screen.getByLabelText(i18n.t('appraiser.assignmentDetail.summaryLabel'))
    expect(summaryTextarea).toHaveAttribute('id', 'summary-text')
    expect(document.body.textContent).not.toContain('file ID đã xác nhận')
  })

  test(
    'formats VND input, enforces extreme outlier confirmation checkbox and ConfirmDialog, and submits structured report',
    { timeout: 20000 },
    async () => {
      const user = userEvent.setup()
      renderPage()

      const goToStep = async (step) =>
        user.click(
          await screen.findByRole('tab', {
            name: new RegExp(i18n.t(`appraiser.assignmentDetail.steps.${step}`)),
          }),
        )
      await goToStep('valuation')
      const priceInput = await screen.findByLabelText(
        i18n.t('appraiser.assignmentDetail.assessedValue'),
        { exact: false },
      )
      await user.type(priceInput, '134444444')
      expect(priceInput).toHaveValue('134.444.444')

      expect(screen.getByText('+900%')).toBeInTheDocument()
      const outlierAlert = screen.getByRole('alert')
      expect(within(outlierAlert).getByText(/13\.444\.444/)).toBeInTheDocument()

      const summaryTextarea = screen.getByLabelText(
        i18n.t('appraiser.assignmentDetail.summaryLabel'),
      )
      await goToStep('defect')
      await user.type(
        screen.getByLabelText(i18n.t('appraiser.checklist.detailLabels.defectNotes')),
        'Xước cạnh trái',
      )
      await goToStep('conclusion')
      await user.type(
        summaryTextarea,
        'Đã kiểm tra ngoại hình, màn hình, pin 92% và đối chiếu thị trường.',
      )

      const submitBtn = screen.getByRole('button', {
        name: i18n.t('appraiser.assignmentDetail.submitReport'),
      })
      await user.click(submitBtn)

      expect(
        await screen.findByText(i18n.t('appraiser.assignmentDetail.outlierConfirmRequired')),
      ).toBeInTheDocument()
      expect(submitAppraisalReport).not.toHaveBeenCalled()

      const outlierCheckbox = screen.getByRole('checkbox', {
        name: i18n.t('appraiser.assignmentDetail.outlierConfirmCheckbox'),
      })
      await user.click(outlierCheckbox)
      await goToStep('conclusion')
      await user.click(
        screen.getByRole('button', { name: i18n.t('appraiser.assignmentDetail.submitReport') }),
      )

      const dialog = await screen.findByRole('alertdialog')
      expect(within(dialog).getByText(/13\.444\.444/)).toBeInTheDocument()
      expect(within(dialog).getAllByText(/134\.444\.444/).length).toBeGreaterThanOrEqual(1)
      expect(submitAppraisalReport).not.toHaveBeenCalled()

      const confirmBtn = within(dialog).getByRole('button', {
        name: i18n.t('appraiser.assignmentDetail.submitReport'),
      })
      await user.click(confirmBtn)

      await waitFor(() => {
        expect(submitAppraisalReport).toHaveBeenCalledTimes(1)
      })

      const callArgs = JSON.stringify(vi.mocked(submitAppraisalReport).mock.calls[0])
      expect(callArgs).toContain('Xước cạnh trái')
      expect(callArgs).toContain('Đã kiểm tra ngoại hình')
      expect(callArgs).toContain('"assessedValue":134444444')
      expect(callArgs).toContain('"confirmOutlierPrice":true')
      expect(callArgs).toContain('[STRUCTURED_APPRAISAL_V1]')
    },
  )
})
