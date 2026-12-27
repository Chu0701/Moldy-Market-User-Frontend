import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/confirmation/confirmContext'
import { Button } from '@/components/ui/button'
import {
  getStoreOrderConfirmErrorKey,
  isStoreOrderConfirmable,
} from '@/features/orders/storeOrdersState'

/**
 * @param {{
 *   order: object,
 *   mutation: object,
 *   canConfirm: boolean,
 *   disabled?: boolean,
 *   size?: 'sm' | 'default',
 * }} props
 */
export function ConfirmStoreOrderButton({
  order,
  mutation,
  canConfirm,
  disabled = false,
  size = 'sm',
}) {
  const { t } = useTranslation()
  const { confirm } = useConfirm()

  if (!canConfirm || !isStoreOrderConfirmable(order)) {
    return null
  }

  const sameOrder = !mutation.variables?.cancellation && mutation.variables?.orderId === order.id

  const isOnlineBanking = order.paymentMethod === 'ONLINE_BANKING'

  function requestConfirm(event) {
    event?.stopPropagation?.()

    if (disabled || mutation.isPending) return

    void confirm({
      title: isOnlineBanking
        ? t('confirmation.confirmStoreOrder.onlineTitle')
        : t('confirmation.confirmStoreOrder.title'),

      description: isOnlineBanking
        ? t('confirmation.confirmStoreOrder.onlineDescription')
        : t('confirmation.confirmStoreOrder.description'),

      targetLabel: order.orderCode,

      confirmText: t('confirmation.confirmStoreOrder.action'),

      onConfirm: () => mutation.confirmOrder(order.id),

      getErrorMessage: (error) => t(getStoreOrderConfirmErrorKey(error)),

      canRetry: (error) => getStoreOrderConfirmErrorKey(error) === 'storeOrders.confirmError',
    })
  }

  return (
    <Button
      type="button"
      size={size}
      className={
        size === 'sm'
          ? 'h-8 shrink-0 px-3.5 text-xs whitespace-nowrap'
          : 'min-h-10 shrink-0 whitespace-nowrap'
      }
      disabled={disabled || mutation.isPending || (sameOrder && mutation.isSuccess)}
      onClick={requestConfirm}
    >
      {t(sameOrder && mutation.isPending ? 'storeOrders.confirming' : 'storeOrders.confirm')}
    </Button>
  )
}
