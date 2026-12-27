import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { meQueryKey } from '@/features/auth/hooks/useSession'
import {
  getStoreOrderAccess,
  isStoreOrderConfirmable,
  storeOrdersKeys,
} from '@/features/orders/storeOrdersState'
import { myStoreQueryKey } from '@/features/stores/hooks/useMyStore'
import { getAccessToken } from '@/lib/tokenStorage'
import { ApiError } from '@/services/api/ApiError'
import { cancelStoreOrder, confirmStoreOrder } from '@/services/orders/storeOrderService'

export function useConfirmStoreOrder({ userId, storeId, queryKey }) {
  const client = useQueryClient()
  const locked = useRef(false)
  const isCurrent = (actorId) =>
    Boolean(getAccessToken() && actorId && client.getQueryData(meQueryKey)?.id === actorId)
  const mutation = useMutation({
    retry: false,
    mutationFn: async ({ actorId, targetStoreId, orderId, pageKey, cancellation }) => {
      if (!isCurrent(actorId)) return null
      const profile = client.getQueryData(meQueryKey)
      const ownerKey = myStoreQueryKey(actorId)
      const staffKey = ['stores', 'staff-me', actorId]
      const access = getStoreOrderAccess(
        profile,
        client.getQueryData(ownerKey),
        client.getQueryData(staffKey),
      )
      if (
        !(cancellation ? access.canCancel : access.canConfirm) ||
        access.storeId !== targetStoreId ||
        client.getQueryState(access.kind === 'staff' ? staffKey : ownerKey)?.error
      ) {
        throw new ApiError({
          status: 403,
          code: 'ACCESS_DENIED',
          message: 'Store order permission required',
        })
      }
      await client.cancelQueries({ queryKey: storeOrdersKeys.all(actorId, targetStoreId) })
      if (!isCurrent(actorId)) return null
      const order = client.getQueryData(pageKey)?.items?.find((item) => item.id === orderId)

      if (
        !order ||
        order.storeId !== targetStoreId ||
        !isStoreOrderConfirmable(order) ||
        client.getQueryState(pageKey)?.error
      ) {
        throw new ApiError({
          status: 400,
          code: 'INVALID_ORDER_STATE',
          message: 'Order state changed',
        })
      }
      if (cancellation)
        return cancelStoreOrder({ storeId: targetStoreId, orderId, ...cancellation })
      return confirmStoreOrder({ orderId })
    },
    onSettled: async (_data, _error, { actorId, targetStoreId }) => {
      if (!isCurrent(actorId)) return
      await client.invalidateQueries({ queryKey: storeOrdersKeys.all(actorId, targetStoreId) })
    },
  })

  async function submit(orderId, cancellation) {
    if (locked.current) return null
    locked.current = true
    try {
      return await mutation.mutateAsync({
        actorId: userId,
        targetStoreId: storeId,
        orderId,
        pageKey: queryKey,
        cancellation,
      })
    } finally {
      locked.current = false
    }
  }

  return { ...mutation, confirmOrder: (id) => submit(id), cancelOrder: submit }
}
