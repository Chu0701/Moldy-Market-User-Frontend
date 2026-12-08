import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import i18n from '@/i18n'
import { clearAccessToken, setAccessToken } from '@/lib/tokenStorage'
import {
  deactivateMyAppraiserProfile,
  getMyAppraiserProfile,
  getMyAppraiserStatus,
  reactivateMyAppraiserProfile,
  registerAsAppraiser,
  updateMyAppraiserProfile,
} from '@/services/appraiser/appraiserService'
import { getCategoryTree } from '@/services/categories/categoryService'
import { uploadMediaFile } from '@/services/files/fileUploadService'
import { getMe } from '@/services/users/userService'
import { AppraiserProfilePage } from './AppraiserProfilePage'
import { ConfirmProvider } from '@/components/confirmation/ConfirmProvider'

vi.mock('@/services/users/userService', () => ({ getMe: vi.fn() }))
vi.mock('@/services/categories/categoryService', () => ({ getCategoryTree: vi.fn() }))
vi.mock('@/services/files/fileUploadService', () => ({ uploadMediaFile: vi.fn() }))
vi.mock('@/services/appraiser/appraiserService', () => ({
  getMyAppraiserProfile: vi.fn(),
  getMyAppraiserStatus: vi.fn(),
  registerAsAppraiser: vi.fn(),
  updateMyAppraiserProfile: vi.fn(),
  deactivateMyAppraiserProfile: vi.fn(),
  reactivateMyAppraiserProfile: vi.fn(),
}))

const CAT_ELECTRONICS = '11111111-1111-4111-8111-111111111111'
const CAT_PHONE = '22222222-2222-4222-8222-222222222222'
const CAT_LAPTOP = '33333333-3333-4333-8333-333333333333'
const CAT_WATCH = '44444444-4444-4444-8444-444444444444'

const categoriesTree = [
  {
    id: CAT_ELECTRONICS,
    name: 'Điện tử',
    children: [
      { id: CAT_PHONE, name: 'Điện thoại', children: [] },
      { id: CAT_LAPTOP, name: 'Laptop', children: [] },
    ],
  },
  { id: CAT_WATCH, name: 'Đồng hồ', children: [] },
]

const sessionUser = {
  id: 'user-1',
  fullName: 'Trần Minh Khoa',
  roles: ['USER'],
  avatarUrl: null,
}

let queryClient

function renderPage() {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/appraiser/profile']}>
        <ConfirmProvider>
          <AppraiserProfilePage />
        </ConfirmProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(async () => {
  setAccessToken('test-token')
  vi.mocked(getMe).mockReset().mockResolvedValue(sessionUser)
  vi.mocked(getCategoryTree).mockReset().mockResolvedValue(categoriesTree)
  vi.mocked(getMyAppraiserProfile).mockReset()
  vi.mocked(getMyAppraiserStatus).mockReset()
  vi.mocked(registerAsAppraiser).mockReset()
  vi.mocked(updateMyAppraiserProfile).mockReset()
  vi.mocked(deactivateMyAppraiserProfile).mockReset()
  vi.mocked(reactivateMyAppraiserProfile).mockReset()
  vi.mocked(uploadMediaFile).mockReset()
  await i18n.changeLanguage('vi')
})

afterEach(() => {
  clearAccessToken()
  queryClient?.clear()
})

describe('AppraiserProfilePage', () => {
  test('renders onboarding banner, chip picker with search, live preview, and submits registration', async () => {
    const user = userEvent.setup()
    vi.mocked(getMyAppraiserProfile)
      .mockRejectedValueOnce(
        Object.assign(new Error('Not found'), {
          status: 404,
          code: 'APPRAISER_PROFILE_NOT_FOUND',
        }),
      )
      .mockResolvedValue({
        id: 'appraiser-1',
        fullName: 'Trần Minh Khoa',
        status: 'PENDING',
        bio: '5 năm sửa chữa và thẩm định iPhone, MacBook tại TP.HCM.',
        categories: [{ categoryId: CAT_PHONE, categoryName: 'Điện thoại' }],
        totalCompletedAppraisals: 0,
        averageRating: null,
        reviewCount: 0,
      })
    vi.mocked(getMyAppraiserStatus).mockResolvedValue({
      status: 'PENDING',
      verificationLevel: 'UNVERIFIED',
    })
    vi.mocked(registerAsAppraiser).mockResolvedValue({ id: 'appraiser-1', status: 'PENDING' })

    renderPage()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Đăng ký làm thẩm định viên' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Chưa đăng ký').length).toBeGreaterThan(0)
    expect(screen.getByText('Thẩm định sản phẩm cho người mua')).toBeInTheDocument()
    expect(screen.getByText('Nhận thu nhập & điểm uy tín')).toBeInTheDocument()

    // Submit button is locked until bio (>= 10 chars) and >= 1 category are provided.
    const submitButton = screen.getByRole('button', { name: 'Gửi hồ sơ đăng ký' })
    expect(submitButton).toBeDisabled()
    expect(
      screen.getByText(
        'Hoàn thiện giới thiệu (tối thiểu 10 ký tự) và chọn ít nhất 1 lĩnh vực để gửi hồ sơ.',
      ),
    ).toBeInTheDocument()

    // Type bio and verify live character counter + preview update.
    const bioInput = screen.getByLabelText(/Giới thiệu chuyên môn/)
    const sampleBio = '5 năm sửa chữa và thẩm định iPhone, MacBook tại TP.HCM.'
    await user.type(bioInput, sampleBio)
    expect(screen.getByText(`${sampleBio.length}/1.000 ký tự`)).toBeInTheDocument()

    // Accent-insensitive search inside chip picker finds Điện thoại.
    const searchInput = screen.getByPlaceholderText('Tìm lĩnh vực chuyên môn...')
    await user.type(searchInput, 'dien thoai')
    expect(screen.queryByRole('button', { name: 'Đồng hồ' })).not.toBeInTheDocument()

    const phoneChip = screen.getByRole('button', { name: 'Điện thoại' })
    await user.click(phoneChip)
    expect(phoneChip).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByText('Đã chọn 1/10')).toBeInTheDocument()

    // Submit unlocks and calls registerAsAppraiser with selected category UUID.
    expect(submitButton).toBeEnabled()
    await user.click(submitButton)

    await waitFor(() => {
      expect(registerAsAppraiser).toHaveBeenCalledWith(
        {
          bio: sampleBio,
          categoryIds: [CAT_PHONE],
          avatarUrl: '',
        },
        expect.anything(),
      )
    })

    // Post-submit confirmation banner appears and view transitions to PENDING read-only summary.
    expect(await screen.findByText('Đã gửi hồ sơ đăng ký thành công')).toBeInTheDocument()
    expect(screen.getAllByText('Chờ duyệt').length).toBeGreaterThan(0)
  })

  test('renders rejected status banner with explicit rejection reason', async () => {
    vi.mocked(getMyAppraiserProfile).mockResolvedValue({
      id: 'appraiser-2',
      fullName: 'Trần Minh Khoa',
      status: 'REJECTED',
      bio: 'Chuyên thẩm định đồng hồ cơ cổ điển tại Hà Nội.',
      categories: [{ categoryId: CAT_WATCH, categoryName: 'Đồng hồ' }],
      totalCompletedAppraisals: 0,
      averageRating: null,
      reviewCount: 0,
    })
    vi.mocked(getMyAppraiserStatus).mockResolvedValue({
      status: 'REJECTED',
      rejectionReason: 'Thiếu thông tin kinh nghiệm thực tế.',
    })

    renderPage()

    expect(
      await screen.findByText('Lý do: Thiếu thông tin kinh nghiệm thực tế.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Gửi hồ sơ đăng ký' })).not.toBeInTheDocument()
  })

  test('renders active profile edit form and link to public appraiser page', async () => {
    vi.mocked(getMyAppraiserProfile).mockResolvedValue({
      id: 'appraiser-active-99',
      fullName: 'Trần Minh Khoa',
      status: 'ACTIVE',
      bio: 'Chuyên thẩm định iPhone và MacBook chính hãng hơn 5 năm.',
      categories: [{ categoryId: CAT_PHONE, categoryName: 'Điện thoại' }],
      totalCompletedAppraisals: 14,
      averageRating: 4.9,
      reviewCount: 12,
    })
    vi.mocked(getMyAppraiserStatus).mockResolvedValue({
      status: 'ACTIVE',
      verificationLevel: 'BASIC',
    })

    renderPage()

    const publicLink = await screen.findByRole('link', { name: /Xem trang công khai/ })
    expect(publicLink).toHaveAttribute('href', '/appraisers/appraiser-active-99')
    expect(screen.getByRole('button', { name: 'Lưu thay đổi' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Tạm ngưng hoạt động' })).toBeInTheDocument()
  })
})
