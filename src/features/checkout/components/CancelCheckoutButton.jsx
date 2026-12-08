import { useConfirm } from '@/components/confirmation/confirmContext'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import {
  getCancellableCheckoutOrder,
  getCancelCheckoutErrorKey,
} from '@/features/checkout/cancelCheckout'

/** @param {{ checkout: object, mutation: object, disabled?: boolean }} props */
export function CancelCheckoutButton({ checkout, mutation, disabled = false }) {
  const { t } = useTranslation()
  const { confirm } = useConfirm()
  const orderId = getCancellableCheckoutOrder(checkout, mutation.userId)
  if (!orderId && !mutation.error) return null

  function confirmCancel() {
    if (disabled || mutation.isPending || !orderId) return
    void confirm({
      title: t('confirmation.cancelCheckout.title'),
      description: t('confirmation.cancelCheckout.description'),
      targetLabel: t('confirmation.cancelCheckout.target', { count: checkout.orders.length }),
      severity: 'warning',
      confirmText: t('checkoutCancel.action'),
      onConfirm: () => mutation.mutateAsync(),
      getErrorMessage: (error) => t(getCancelCheckoutErrorKey(error)),
      canRetry: (error) => getCancelCheckoutErrorKey(error) === 'checkoutCancel.error',
    })
  }

  return (
    <div className="grid justify-items-start gap-3">
      {orderId && (
        <>
          <p className="text-sm text-muted-foreground">{t('checkoutCancel.hint')}</p>
          <Button
            type="button"
            variant="destructive"
            disabled={disabled || mutation.isPending}
            onClick={() => void confirmCancel()}
          >
            {t(mutation.isPending ? 'checkoutCancel.pending' : 'checkoutCancel.action')}
          </Button>
        </>
      )}

      {mutation.error && (
        <p role="alert" className="checkout-error">
          {t(getCancelCheckoutErrorKey(mutation.error))}
        </p>
      )}
    </div>
  )
}
