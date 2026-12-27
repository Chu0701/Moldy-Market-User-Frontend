import { useState } from 'react'
import { Dialog } from 'radix-ui'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { isStoreOrderConfirmable } from '../storeOrdersState'

const reasons = [
  'OUT_OF_STOCK',
  'PRODUCT_DAMAGED',
  'INCORRECT_LISTING',
  'UNABLE_TO_SHIP',
  'BUYER_REQUEST',
  'OTHER',
]

export function SellerCancellationDialog({ order, mutation, disabled, onClose }) {
  const { t } = useTranslation()
  const [code, setCode] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const other = code === 'OTHER'
  const invalid = !code || (other && reason.trim().length < 10)
  const eligible = isStoreOrderConfirmable(order)
  const pending = mutation.isPending
  const label = (key) => t('storeOrders.cancel.' + key)
  async function submit(event) {
    event.preventDefault()
    if (disabled || invalid || !eligible) return
    try {
      await mutation.cancelOrder(order.id, { reasonCode: code, reason: reason.trim() })
      onClose()
    } catch (err) {
      setError(!err.status || err.status >= 500 ? 'uncertain' : 'failed')
    }
  }
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !pending) onClose()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[70] bg-black/45" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-[71] w-[min(92vw,28rem)] max-h-[90dvh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-xl bg-card p-6 text-foreground shadow-lg">
          <Dialog.Title className="text-lg font-semibold">
            {label('action')} {order?.orderCode}
          </Dialog.Title>
          <Dialog.Description className="my-3 text-sm text-muted-foreground">
            {label(
              !eligible
                ? 'changed'
                : order.paymentMethod === 'COD'
                  ? 'cod'
                  : order.totalAmount > 0
                    ? 'online'
                    : 'zero',
            )}
          </Dialog.Description>
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm font-medium">
              {label('reason')}
              <select
                required
                disabled={pending}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="mt-2 block w-full rounded-md border bg-background p-2"
              >
                <option value="">{label('choose')}</option>
                {reasons.map((value) => (
                  <option key={value} value={value}>
                    {label('reasons.' + value)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium">
              {label(other ? 'required' : 'optional')}
              <textarea
                className="mt-2 block w-full rounded-md border bg-background p-2"
                rows={3}
                maxLength={500}
                required={other}
                disabled={pending}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <p className="text-xs text-muted-foreground">
              {label('visible')} · {reason.length}/500
            </p>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {label(error)}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={pending} onClick={onClose}>
                {label('back')}
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={disabled || invalid || !eligible || !!error}
              >
                {label(pending ? 'pending' : 'submit')}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
