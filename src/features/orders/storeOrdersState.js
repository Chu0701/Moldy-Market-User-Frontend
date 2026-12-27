import { orderStatusKeys } from '@/features/orders/orderStatus'
import { getStoreContext } from '@/features/stores/getStoreContext'

export function getStoreOrderAccess(profile, ownerStore, staffProfile) {
  const { kind, storeId: staffStoreId, canReadOrders } = getStoreContext(profile, staffProfile)
  const storeId = kind === 'owner' ? (ownerStore?.id ?? null) : (staffStoreId ?? null)
  const canRead = Boolean(
    storeId && (kind === 'owner' ? ownerStore.status !== 'BLOCKED' : canReadOrders),
  )
  const canCancel =
    canRead && (kind === 'owner' || staffProfile?.permissions?.includes('ORDER_CANCEL'))
  return { kind, storeId, canRead, canConfirm: canRead, canCancel: Boolean(canCancel) }
}

export function readStoreOrderParams(params) {
  const pageText = params.get('page') ?? '1'
  const page = Number(pageText)
  const status = params.get('status') ?? ''
  const valid =
    /^[1-9]\d*$/.test(pageText) &&
    Number.isSafeInteger(page) &&
    (page - 1) * 20 <= 2147483647 &&
    params.getAll('page').length <= 1 &&
    params.getAll('status').length <= 1 &&
    (!status || Object.hasOwn(orderStatusKeys, status))

  return { page, status, valid }
}

export const storeOrdersKeys = {
  all: (userId, storeId) => ['orders', 'store', userId, storeId],
  page: (userId, storeId, { page, status }) => [
    'orders',
    'store',
    userId,
    storeId,
    { page, status },
  ],
}

export function getStoreOrderConfirmErrorKey(error) {
  if (!error?.status || error.status >= 500) return 'storeOrders.confirmUncertain'
  if (error.code === 'INVALID_ORDER_STATE') return 'storeOrders.stateChanged'
  if ([403, 404].includes(error.status)) return 'storeOrders.confirmForbidden'
  return 'storeOrders.confirmError'
}

/**
 * Determines whether an order is eligible for seller confirmation.
 *
 * COD: payment is collected after delivery.
 * Online banking: payment must already be successful.
 *
 * @param {{
 *   status?: string,
 *   paymentMethod?: string | null,
 *   paymentStatus?: string | null,
 *   paidAt?: string | null
 * } | null | undefined} order
 * @returns {boolean}
 */
export function isStoreOrderConfirmable(order) {
  if (!order || order.status !== 'PENDING_CONFIRMED') {
    return false
  }

  if (order.confirmationDeadline && Date.parse(order.confirmationDeadline) <= Date.now())
    return false

  if (order.paymentMethod === 'COD') {
    return order.paymentStatus === 'PENDING'
  }

  if (order.paymentMethod === 'ONLINE_BANKING') {
    return (
      order.paymentStatus === 'SUCCESSFUL' &&
      typeof order.paidAt === 'string' &&
      Number.isFinite(Date.parse(order.paidAt))
    )
  }

  return false
}
