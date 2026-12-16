import { apiClient } from '@/services/api/client'
import { unwrap } from '@/services/api/unwrap'

/** @param {{ productIds: string[], receiverName: string, phoneNumber: string, shippingAddress: string, method: 'COD'|'ONLINE_BANKING', note?: string, voucherCode?: string, platformVoucherCode?: string, storeVoucherCode?: string }} input */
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
  const normalizedVoucher = typeof voucherCode === 'string' ? voucherCode.trim() : ''
  const normalizedPlatformVoucher =
    typeof platformVoucherCode === 'string' ? platformVoucherCode.trim() : ''
  const normalizedStoreVoucher = typeof storeVoucherCode === 'string' ? storeVoucherCode.trim() : ''
  if (normalizedVoucher && (normalizedPlatformVoucher || normalizedStoreVoucher)) {
    throw new TypeError('voucherCode cannot be combined with issuer-specific voucher codes')
  }
  const response = await apiClient.post('/api/v1/checkout-groups', {
    orderItems: productIds.map((productId) => ({ productId })),
    receiverName,
    phoneNumber,
    shippingAddress,
    method,
    note,
    ...(normalizedVoucher ? { voucherCode: normalizedVoucher } : {}),
    ...(normalizedPlatformVoucher ? { platformVoucherCode: normalizedPlatformVoucher } : {}),
    ...(normalizedStoreVoucher ? { storeVoucherCode: normalizedStoreVoucher } : {}),
  })
  return unwrap(response)
}

export async function getCheckout({ checkoutId, signal }) {
  const response = await apiClient.get(
    '/api/v1/checkout-groups/' + encodeURIComponent(checkoutId),
    { signal },
  )
  return unwrap(response)
}
