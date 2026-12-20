import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { OrderDisputePanel } from '@/features/disputes/components/OrderDisputePanel'
import i18n from '@/i18n'

vi.mock('@/services/disputes/disputeService', () => ({
  getOrderDispute: vi.fn().mockResolvedValue(null),
  createDispute: vi.fn().mockResolvedValue({}),
  cancelDispute: vi.fn().mockResolvedValue({}),
}))

function renderPanel(order) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={queryClient}>
      <OrderDisputePanel order={order} />
    </QueryClientProvider>,
  )
}

describe('OrderDisputePanel', () => {
  it('allows opening a dispute for a paid SHIPPING order and defaults to ITEM_NOT_RECEIVED', async () => {
    await i18n.changeLanguage('vi')
    const user = userEvent.setup()

    renderPanel({
      id: 'order-paid-shipping',
      status: 'SHIPPING',
      paidAt: '2026-12-01T10:00:00Z',
    })

    const openBtn = await screen.findByRole('button', { name: i18n.t('disputes.openAction') })
    await user.click(openBtn)

    const reasonSelect = screen.getByLabelText(i18n.t('disputes.reasonLabel'))
    expect(reasonSelect).toHaveValue('ITEM_NOT_RECEIVED')
  })

  it('hides the dispute panel for an unpaid COD SHIPPING order', async () => {
    await i18n.changeLanguage('vi')
    const { container } = renderPanel({
      id: 'order-unpaid-cod',
      status: 'SHIPPING',
      paidAt: null,
    })

    expect(container).toBeEmptyDOMElement()
  })
})
