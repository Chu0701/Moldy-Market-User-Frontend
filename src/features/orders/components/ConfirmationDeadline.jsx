import { useTranslation } from 'react-i18next'

import { OrderDate } from '@/features/orders/components/OrderDate'

export function ConfirmationDeadline({ order, compact = false }) {
  const { t } = useTranslation()
  if (
    order.cancelledBy === 'SYSTEM' &&
    order.cancelReason === 'Seller confirmation deadline expired'
  ) {
    return <span className="block text-sm">{t('sellerConfirmation.expired')}</span>
  }
  if (order.status !== 'PENDING_CONFIRMED' || !order.confirmationDeadline) return null

  return (
    <span className="block text-xs text-amber-800 dark:text-amber-300">
      {t('sellerConfirmation.deadline')} <OrderDate value={order.confirmationDeadline} />
      {!compact && <span className="block">{t('sellerConfirmation.hint')}</span>}
    </span>
  )
}
