import { render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { useOrderDispute } from '@/features/disputes/hooks/useDisputes'
import { OrderDisputePanel } from './OrderDisputePanel'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key) => key, i18n: { language: 'vi' } }),
}))
vi.mock('@/features/disputes/hooks/useDisputes', () => ({
  useOrderDispute: vi.fn(),
  useCreateDispute: () => ({}),
  useCancelDispute: () => ({}),
}))

it.each(['CONFIRMED', 'SHIPPING', 'DELIVERED', 'COMPLETED'])(
  'allows the buyer to open a dispute when the API permits it for %s',
  (status) => {
    useOrderDispute.mockReturnValue({ data: null, isSuccess: true })
    render(<OrderDisputePanel order={{ id: 'order', status, canOpenDispute: true }} />)
    expect(screen.getByRole('button', { name: 'disputes.openAction' })).toBeEnabled()
  },
)

it.each([
  [false, true, false],
  [undefined, true, false],
  [true, false, false],
  [true, true, true],
])(
  'hides the action when permission or fresh data is missing (%s, %s, %s)',
  (canOpenDispute, isSuccess, isFetching) => {
    useOrderDispute.mockReturnValue({ data: null, isSuccess, isFetching })
    render(<OrderDisputePanel order={{ id: 'order', status: 'COMPLETED', canOpenDispute }} />)
    expect(screen.queryByRole('button', { name: 'disputes.openAction' })).toBeNull()
  },
)
