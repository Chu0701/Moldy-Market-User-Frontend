import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

import i18n from '@/i18n'
import { clearAccessToken, setAccessToken } from '@/lib/tokenStorage'
import { getSellerOverview } from '@/services/analytics/analyticsService'
import { getStoreOrders } from '@/services/orders/storeOrderService'
import { getStoreReviews } from '@/services/reviews/reviewService'
import { getMyStore } from '@/services/stores/storeService'
import { getMe } from '@/services/users/userService'
import { StoreOverviewPage } from './StoreOverviewPage'

vi.mock('@/services/users/userService', () => ({ getMe: vi.fn() }))
vi.mock('@/services/stores/storeService', () => ({
  getMyStore: vi.fn(),
  getMyStaffProfile: vi.fn(),
  getPublicStore: vi.fn(),
}))
vi.mock('@/services/analytics/analyticsService', () => ({ getSellerOverview: vi.fn() }))
vi.mock('@/services/reviews/reviewService', () => ({ getStoreReviews: vi.fn() }))
vi.mock('@/services/orders/storeOrderService', () => ({ getStoreOrders: vi.fn() }))

const owner = { id: 'owner-1', fullName: 'Chu', roles: ['OWNER'], permissions: [] }
const store = {
  id: 'store-1',
  ownerId: 'owner-1',
  name: 'Shop test',
  description: 'Mô tả gian hàng',
  pickupAddress: 'Hà Nội',
  status: 'ACTIVE',
}

let queryClient

function renderPage() {
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/store']}>
        <StoreOverviewPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

beforeEach(async () => {
  setAccessToken('store-overview-token')
  vi.mocked(getMe).mockReset().mockResolvedValue(owner)
  vi.mocked(getMyStore).mockReset().mockResolvedValue(store)
  vi.mocked(getSellerOverview).mockReset().mockResolvedValue({
    totalRevenue: 13001000,
    totalOrders: 3,
    soldProducts: 2,
    activeProducts: 5,
  })
  vi.mocked(getStoreReviews).mockReset().mockResolvedValue({ totalReviews: 0, averageRating: 0 })
  vi.mocked(getStoreOrders).mockReset()
  await i18n.changeLanguage('vi')
})

afterEach(() => {
  clearAccessToken()
  queryClient?.clear()
})

describe('StoreOverviewPage pending orders', () => {
  test('queries PENDING_CONFIRMED orders oldest-first and renders pending orders card', async () => {
    vi.mocked(getStoreOrders).mockResolvedValue({
      items: [
        {
          id: 'order-1',
          orderCode: 'MM-2026-001',
          storeId: store.id,
          status: 'PENDING_CONFIRMED',
          totalAmount: 13444444,
          receiverName: 'Nguyễn Văn A',
          createdAt: '2026-12-06T08:00:00Z',
          items: [{ id: 'item-1', productId: 'prod-1', productName: 'iPhone 16 Pro Max 256 GB' }],
        },
      ],
      page: 1,
      size: 20,
      totalElements: 1,
      hasNext: false,
    })

    renderPage()

    expect(await screen.findByText('MM-2026-001')).toBeInTheDocument()
    expect(screen.getByText(/iPhone 16 Pro Max 256 GB/)).toBeInTheDocument()
    expect(screen.getByText(/Nguyễn Văn A/)).toBeInTheDocument()
    expect(screen.getByText('1 đơn chờ xác nhận')).toBeInTheDocument()
    expect(
      screen.queryByText('Hiện không có đơn hàng nào đang chờ xác nhận.'),
    ).not.toBeInTheDocument()

    expect(getStoreOrders).toHaveBeenCalledWith(
      expect.objectContaining({
        storeId: 'store-1',
        page: 1,
        status: 'PENDING_CONFIRMED',
        oldestFirst: true,
      }),
    )

    const manageLink = screen.getByRole('link', { name: /Quản lý đơn hàng/ })
    expect(manageLink).toHaveAttribute('href', '/store/orders?status=PENDING_CONFIRMED')
    const processLink = screen.getByRole('link', { name: 'Xử lý đơn' })
    expect(processLink).toHaveAttribute('href', '/store/orders?status=PENDING_CONFIRMED')
  })

  test('shows retryable error state instead of false empty state when getStoreOrders fails', async () => {
    const user = userEvent.setup()
    vi.mocked(getStoreOrders)
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        items: [],
        page: 1,
        size: 20,
        totalElements: 0,
        hasNext: false,
      })

    renderPage()

    expect(
      await screen.findByText('Không thể tải danh sách đơn hàng chờ xác nhận.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Hiện không có đơn hàng nào đang chờ xác nhận.'),
    ).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Thử lại' }))
    await waitFor(() => {
      expect(screen.getByText('Hiện không có đơn hàng nào đang chờ xác nhận.')).toBeInTheDocument()
    })
  })
})
