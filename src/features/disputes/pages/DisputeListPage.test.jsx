import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import '@/i18n'

import { DisputeListPage } from '@/features/disputes/pages/DisputeListPage'
import { getMyDisputes, getSellerDisputes } from '@/services/disputes/disputeService'

vi.mock('@/features/auth/hooks/useSession', () => ({
  useSession: () => ({
    hasAccessToken: true,
    profileQuery: { isPending: false, isError: false, data: { id: 'buyer-1' } },
  }),
}))

vi.mock('@/services/disputes/disputeService', () => ({
  getMyDisputes: vi.fn(),
  getSellerDisputes: vi.fn(),
  cancelDispute: vi.fn(),
  getMyDisputeByOrder: vi
    .fn()
    .mockResolvedValue({ status: 'OPEN', description: 'Seller evidence', imageUrls: [] }),
}))

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/disputes']}>
        <DisputeListPage />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('DisputeListPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('lists buyer disputes with link to order detail', async () => {
    getMyDisputes.mockResolvedValue([
      {
        id: 'disp-1',
        orderId: 'order-123',
        reason: 'DAMAGED',
        status: 'OPEN',
        createdAt: '2026-11-23T01:00:00Z',
      },
    ])

    renderPage()

    expect(await screen.findByText(/order-123/i)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /xem đơn|view order/i })).toHaveAttribute(
      'href',
      '/orders/order-123',
    )
  })

  it('separates sales from purchases and keeps seller disputes read-only', async () => {
    getMyDisputes.mockResolvedValue([])
    getSellerDisputes.mockResolvedValue([
      {
        id: 'seller-dispute',
        orderId: 'order-seller',
        reason: 'DAMAGED',
        status: 'OPEN',
        createdAt: '2026-12-24T01:00:00Z',
      },
    ])
    renderPage()
    fireEvent.click(await screen.findByRole('button', { name: /đơn tôi bán|my sales/i }))
    const sale = await screen.findByText(/order-seller/i)
    expect(getSellerDisputes).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('link', { name: /xem đơn|view order/i })).toBeNull()
    fireEvent.click(sale.closest('li').querySelector('button'))
    expect(await screen.findByRole('dialog')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /rút khiếu nại|withdraw/i })).toBeNull()
  })

  it('shows empty state when buyer has no disputes', async () => {
    getMyDisputes.mockResolvedValue([])
    renderPage()
    expect(await screen.findByRole('link', { name: /đơn mua|orders/i })).toHaveAttribute(
      'href',
      '/orders',
    )
  })

  it('shows error state on failure', async () => {
    getMyDisputes.mockRejectedValue({ status: 500 })
    renderPage()
    expect(await screen.findByRole('alert')).toBeInTheDocument()
  })
})
