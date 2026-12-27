import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import i18n from '@/i18n'
import { clearAccessToken, setAccessToken } from '@/lib/tokenStorage'
import { getMe } from '@/services/users/userService'
import {
  cancelMyWithdrawal,
  getSettlementAccount,
  updateSettlementAccount,
  getMyWallet,
  getMyWalletTransactions,
  getMyWithdrawals,
  requestWithdrawal,
} from '@/services/wallet/walletService'
import { WalletPage } from './WalletPage'

vi.mock('@/services/users/userService', () => ({ getMe: vi.fn() }))
vi.mock('@/services/wallet/walletService', () => ({
  getSettlementAccount: vi.fn(),
  updateSettlementAccount: vi.fn(),
  getMyWallet: vi.fn(),
  getMyWalletTransactions: vi.fn(),
  getMyWithdrawals: vi.fn(),
  requestWithdrawal: vi.fn(),
  cancelMyWithdrawal: vi.fn(),
}))

const profile = {
  id: 'wallet-user',
  fullName: 'Nguyen Van A',
  bankName: 'Vietcombank',
  bankAccountNumber: '0123456789',
}

let queryClient

beforeEach(async () => {
  setAccessToken('wallet-token')
  vi.mocked(getSettlementAccount)
    .mockReset()
    .mockResolvedValue({ linked: false, holderName: profile.fullName })
  vi.mocked(updateSettlementAccount).mockReset()
  vi.mocked(getMe).mockReset().mockResolvedValue(profile)
  vi.mocked(getMyWallet).mockReset().mockResolvedValue({
    userId: profile.id,
    availableBalance: 250000,
    pendingWithdrawBalance: 50000,
    pendingSettlementBalance: 875000,
    heldBalance: 0,
    status: 'ACTIVE',
  })
  vi.mocked(getMyWithdrawals)
    .mockReset()
    .mockResolvedValue([
      {
        id: 7,
        amount: 50000,
        bankName: 'Vietcombank',
        maskedBankAccountNumber: '****6789',
        bankAccountHolder: 'Nguyen Van A',
        status: 'REQUESTED',
        requestedAt: '2026-11-23T08:00:00Z',
      },
    ])
  vi.mocked(getMyWalletTransactions)
    .mockReset()
    .mockResolvedValue([
      {
        id: 1,
        transactionType: 'REFUND',
        amount: 300000,
        availableBalanceAfter: 300000,
        description: 'Dispute refund for order ORD-1',
        createdAt: '2026-11-23T07:00:00Z',
      },
    ])
  vi.mocked(requestWithdrawal).mockReset().mockResolvedValue({ id: 8, status: 'REQUESTED' })
  vi.mocked(cancelMyWithdrawal).mockReset().mockResolvedValue({ id: 7, status: 'CANCELLED' })
  await i18n.changeLanguage('vi')
})

afterEach(() => {
  clearAccessToken()
  queryClient?.clear()
})

function renderWallet() {
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={queryClient}>
      <WalletPage />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

test('renders balances, withdrawal history, and refund transactions', async () => {
  renderWallet()
  expect(await screen.findByRole('heading', { name: 'Ví của tôi' })).toBeInTheDocument()
  expect(screen.getByText(/250\.000/)).toBeInTheDocument()
  expect(await screen.findByText(/Vietcombank • \*\*\*\*6789/)).toBeInTheDocument()
  expect(await screen.findByText('Hoàn tiền tranh chấp')).toBeInTheDocument()
})

test('shows pending settlements to owners without increasing the withdrawal limit', async () => {
  vi.mocked(getMe).mockResolvedValue({ ...profile, roles: ['USER', 'OWNER'] })
  const user = renderWallet()
  const card = await screen.findByRole('article', { name: 'Chờ giải ngân' })
  expect(card).toHaveTextContent(/875\.000/)
  expect(screen.getByText('Đang chờ rút')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Rút tối đa' }))
  const amount = screen.getByLabelText('Số tiền rút (VND)')
  expect(amount).toHaveValue(250000)
  await user.clear(amount)
  await user.type(amount, '251000')
  await user.click(screen.getByRole('button', { name: 'Gửi yêu cầu rút tiền' }))
  expect(await screen.findByText(/Số dư khả dụng không đủ/)).toBeInTheDocument()
  expect(requestWithdrawal).not.toHaveBeenCalled()
})

test('shows a zero pending balance in English when the owner has no pending transfers', async () => {
  await i18n.changeLanguage('en')
  vi.mocked(getMe).mockResolvedValue({ ...profile, roles: ['OWNER'] })
  vi.mocked(getMyWallet).mockResolvedValue({ userId: profile.id, pendingSettlementBalance: 0 })
  renderWallet()
  const card = await screen.findByRole('article', { name: 'Pending settlement' })
  expect(card).toHaveTextContent(/₫\s*0/)
})

test.each(['STAFF', 'USER'])('keeps the personal wallet layout for %s', async (role) => {
  vi.mocked(getMe).mockResolvedValue({ ...profile, roles: [role] })
  renderWallet()
  expect(await screen.findByText('Số dư khả dụng')).toBeInTheDocument()
  expect(screen.queryByText('Chờ giải ngân')).not.toBeInTheDocument()
  expect(screen.queryByText(/875\.000/)).not.toBeInTheDocument()
  expect(getSettlementAccount).not.toHaveBeenCalled()
})

test('owner confirms matching bank details and can unlink without touching withdrawals', async () => {
  vi.mocked(getMe).mockResolvedValue({ ...profile, roles: ['OWNER'] })
  vi.mocked(updateSettlementAccount)
    .mockResolvedValueOnce({
      linked: true,
      bankName: 'Bank',
      maskedAccountNumber: '****5678',
      holderName: profile.fullName,
    })
    .mockResolvedValueOnce({ linked: false, holderName: profile.fullName })
  const user = renderWallet()
  await user.click(await screen.findByRole('button', { name: 'Liên kết ngân hàng' }))
  await user.type(screen.getByLabelText('Ngân hàng nhận tiền'), 'Bank')
  await user.type(screen.getByLabelText(/Số tài khoản nhận tiền/), '0012345678')
  await user.type(screen.getByLabelText('Nhập lại số tài khoản'), '001234567')
  await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'testpass')
  expect(screen.getByText('Xác nhận thay đổi')).toBeDisabled()
  const acknowledgement = screen.getByRole('checkbox', { name: /chịu trách nhiệm/ })
  await user.click(acknowledgement)
  await user.click(screen.getByText('Xác nhận thay đổi'))
  expect(updateSettlementAccount).not.toHaveBeenCalled()
  await user.type(screen.getByLabelText('Nhập lại số tài khoản'), '8')
  expect(acknowledgement).not.toBeChecked()
  await user.click(acknowledgement)
  await user.click(screen.getByText('Xác nhận thay đổi'))
  expect(await screen.findByText(/Bank \*\*\*\*5678/)).toBeInTheDocument()
  expect(updateSettlementAccount).toHaveBeenCalledWith({
    linked: true,
    bankName: 'Bank',
    bankAccountNumber: '0012345678',
    detailsConfirmed: true,
    currentPassword: 'testpass',
  })
  await user.click(screen.getByText('Gỡ liên kết'))
  await user.type(screen.getByLabelText('Mật khẩu hiện tại'), 'testpass')
  await user.click(screen.getByText('Xác nhận thay đổi'))
  expect(updateSettlementAccount).toHaveBeenLastCalledWith({
    linked: false,
    currentPassword: 'testpass',
  })
  expect(requestWithdrawal).not.toHaveBeenCalled()
}, 20000)

test('submits a withdrawal request and cancels a pending withdrawal', async () => {
  const user = renderWallet()
  await screen.findByRole('heading', { name: 'Ví của tôi' })

  await waitFor(() => expect(screen.getByLabelText('Tên ngân hàng')).toHaveValue('Vietcombank'))
  await user.type(screen.getByLabelText('Số tiền rút (VND)'), '100000')
  await user.click(screen.getByRole('button', { name: 'Gửi yêu cầu rút tiền' }))

  await screen.findByText('Đã gửi yêu cầu rút tiền.')
  expect(requestWithdrawal).toHaveBeenCalledTimes(1)
  expect(requestWithdrawal).toHaveBeenCalledWith(
    expect.objectContaining({
      amount: 100000,
      bankName: 'Vietcombank',
      bankAccountNumber: '0123456789',
      bankAccountHolder: 'Nguyen Van A',
    }),
  )

  await user.click(screen.getByRole('button', { name: 'Hủy yêu cầu' }))
  await screen.findByText('Đã hủy yêu cầu rút tiền và hoàn lại số dư khả dụng.')
  expect(cancelMyWithdrawal).toHaveBeenCalledWith({ withdrawalId: 7 })
})
