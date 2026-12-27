import { apiClient } from '@/services/api/client'
import { ApiError, FRONTEND_ERROR_CODES } from '@/services/api/ApiError'
import { normalizePagedResponse } from '@/services/api/pagination'
import { unwrap } from '@/services/api/unwrap'

/**
 * @param {{ storeId: string, page?: number, status?: string, signal?: AbortSignal }} input
 */
export async function getStoreOrders({ storeId, page = 1, status, signal }) {
  const response = await apiClient.get(
    '/api/v1/stores/' + encodeURIComponent(storeId) + '/orders',
    {
      params: { page, size: 20, ...(status ? { status } : {}) },
      signal,
    },
  )
  const data = unwrap(response)
  if (
    !Array.isArray(data?.content) ||
    data.page !== page ||
    data.size !== 20 ||
    typeof data.hasNext !== 'boolean' ||
    !Number.isSafeInteger(data.totalElements) ||
    data.totalElements < 0 ||
    data.content.some(
      (order) =>
        !order?.id ||
        order.storeId !== storeId ||
        !Array.isArray(order.items) ||
        ['paymentMethod', 'paymentStatus', 'paidAt'].some(
          (field) => order[field] != null && typeof order[field] !== 'string',
        ),
    )
  ) {
    throw new ApiError({
      status: null,
      code: FRONTEND_ERROR_CODES.UNKNOWN,
      message: 'Invalid store order page',
    })
  }
  return normalizePagedResponse(data)
}

export async function getPersonalSales({ sellerId, page, signal }) {
  const data = unwrap(
    await apiClient.get('/api/v1/orders/seller/me/pending', { params: { page }, signal }),
  )
  if (
    !sellerId ||
    data?.page !== page ||
    !Array.isArray(data?.content) ||
    data.content.some(
      (order) =>
        !order?.id ||
        order.sellerId !== sellerId ||
        order.storeId != null ||
        order.status !== 'PENDING_CONFIRMED' ||
        !Array.isArray(order.items),
    )
  ) {
    throw new ApiError({
      status: null,
      code: FRONTEND_ERROR_CODES.UNKNOWN,
      message: 'Invalid personal sales page',
    })
  }
  return normalizePagedResponse(data)
}

export async function cancelStoreOrder({ storeId, orderId, reasonCode, reason }) {
  return unwrap(
    await apiClient.post(
      '/api/v1/stores/' +
        encodeURIComponent(storeId) +
        '/orders/' +
        encodeURIComponent(orderId) +
        '/cancel',
      { reasonCode, ...(reason?.trim() ? { reason: reason.trim() } : {}) },
    ),
  )
}

/**
 * Confirm a COD order or a successfully paid online banking order.
 *
 * @param {{ orderId: string }} input
 */
export async function confirmStoreOrder({ orderId }) {
  const response = await apiClient.post(
    '/api/v1/orders/seller/' + encodeURIComponent(orderId) + '/confirm',
  )
  return unwrap(response)
}
