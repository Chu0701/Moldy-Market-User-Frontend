import { apiClient } from '@/services/api/client'
import { unwrap } from '@/services/api/unwrap'

// Anchor the server's remaining duration to this browser session's monotonic clock.
// Both checkout creation and polling return the same timestamped API envelope.
function readCheckout(response) {
  const checkout = unwrap(response)
  const serverNow = Date.parse(response.data.timestamp)
  const expires = Date.parse(checkout?.expiredAt)
  if (!Number.isFinite(serverNow) || !Number.isFinite(expires)) return checkout
  return { ...checkout, deadlineMs: performance.now() + (expires - serverNow) }
}

/** @param {{ productIds: string[], receiverName: string, phoneNumber: string, shippingAddress: string, method: 'COD'|'ONLINE_BANKING', note?: string, platformVoucherCode?: string, storeVoucherCode?: string }} input */
export async function createCheckout({
  productIds,
  receiverName,
  phoneNumber,
  shippingAddress,
  method,
  note,
  voucherCode,
  platformVoucherCode,
  storeVoucherCode,
}) {
  const normalizedPlatformVoucher =
    typeof platformVoucherCode === 'string' ? platformVoucherCode.trim() : ''
  const normalizedStoreVoucher = typeof storeVoucherCode === 'string' ? storeVoucherCode.trim() : ''
  if (voucherCode != null && String(voucherCode).trim()) {
    throw new TypeError('Use platformVoucherCode or storeVoucherCode instead of voucherCode')
  }
  const response = await apiClient.post('/api/v1/checkout-groups', {
    orderItems: productIds.map((productId) => ({ productId })),
    receiverName,
    phoneNumber,
    shippingAddress,
    method,
    note,
    ...(normalizedPlatformVoucher ? { platformVoucherCode: normalizedPlatformVoucher } : {}),
    ...(normalizedStoreVoucher ? { storeVoucherCode: normalizedStoreVoucher } : {}),
  })
  return readCheckout(response)
}

export async function getCheckout({ checkoutId, signal }) {
  const response = await apiClient.get(
    '/api/v1/checkout-groups/' + encodeURIComponent(checkoutId),
    { signal },
  )
  return readCheckout(response)
}
