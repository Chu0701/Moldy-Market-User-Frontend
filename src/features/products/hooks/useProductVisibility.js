import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { useToast } from '@/components/feedback/toastContext'
import { meQueryKey } from '@/features/auth/hooks/useSession'
import { productKeys } from '@/features/products/hooks/useProductSearch'
import { getAccessToken } from '@/lib/tokenStorage'
import { changeProductStatus } from '@/services/products/productService'

export function getProductVisibilityErrorKey(error) {
  if (error?.code === 'PRODUCT_STATUS_LOCKED') return 'products.visibility.locked'
  if (error?.status === 403) return 'feedback.forbiddenMessage'
  return 'products.visibility.submitError'
}

function managedKeys(actorId) {
  return [
    ['products', 'mine', actorId],
    ['products', 'store-mine', actorId],
  ]
}

function updateCachedStatus(client, actorId, productId, from, to) {
  const update = (item) =>
    item?.id === productId && item.status === from ? { ...item, status: to } : item
  client.setQueryData(productKeys.detail(productId), update)
  for (const queryKey of managedKeys(actorId)) {
    client.setQueriesData({ queryKey }, (page) =>
      page?.items ? { ...page, items: page.items.map(update) } : page,
    )
  }
}

export function useProductVisibility({ toastErrors = false } = {}) {
  const { t } = useTranslation()
  const { pushToast, undoable } = useToast()
  const client = useQueryClient()
  const currentActor = () => getAccessToken() && client.getQueryData(meQueryKey)?.id
  const mutation = useMutation({
    mutationFn: ({ actorId, productId, nextStatus }) => {
      if (!actorId || actorId !== currentActor()) throw new Error('Visibility session changed')
      return changeProductStatus({ productId, status: nextStatus })
    },
    onMutate: async ({ actorId, productId, from, nextStatus }) => {
      if (!actorId || !['ACTIVE', 'HIDDEN'].includes(from)) return { actorId, optimistic: false }
      await Promise.all([
        client.cancelQueries({ queryKey: productKeys.detail(productId), exact: true }),
        ...managedKeys(actorId).map((queryKey) => client.cancelQueries({ queryKey })),
      ])
      if (currentActor() !== actorId) return { actorId, optimistic: false }
      updateCachedStatus(client, actorId, productId, from, nextStatus)
      return { actorId, optimistic: true }
    },
    onError: (error, { productId, from, nextStatus, isUndo }, context) => {
      if (context?.optimistic && currentActor() === context.actorId) {
        updateCachedStatus(client, context.actorId, productId, nextStatus, from)
      }
      if (toastErrors && !isUndo) pushToast(t(getProductVisibilityErrorKey(error)), 'error')
    },
    onSuccess: (_, { productId, nextStatus, isUndo }, context) => {
      if (isUndo || !context?.actorId || context.actorId !== currentActor()) return
      if (nextStatus !== 'HIDDEN') {
        pushToast(t('products.visibility.shownToast'), 'success')
        return
      }
      undoable({
        message: t('products.visibility.hiddenToast'),
        onUndo: async () => {
          const actorId = context?.actorId
          if (!actorId || actorId !== currentActor()) throw new Error('Visibility session changed')
          const detail = client.getQueryData(productKeys.detail(productId))
          if (detail?.status && detail.status !== 'HIDDEN') return
          const known = managedKeys(actorId)
            .flatMap((queryKey) =>
              client.getQueriesData({ queryKey }).flatMap(([, page]) => page?.items ?? []),
            )
            .filter((item) => item.id === productId)
          if (known.some((item) => item.status !== 'HIDDEN')) return
          await mutation.mutateAsync({
            actorId,
            productId,
            from: 'HIDDEN',
            nextStatus: 'ACTIVE',
            isUndo: true,
          })
        },
      })
    },
    onSettled: async (_, _error, { productId }, context) => {
      if (context?.actorId !== currentActor()) return
      void client.invalidateQueries({ queryKey: ['products', 'search'] })
      void client.invalidateQueries({ queryKey: ['products', 'store-mine'] })
      void client.invalidateQueries({ queryKey: ['products', 'mine'] })
      await client.invalidateQueries({ queryKey: productKeys.detail(productId), exact: true })
    },
  })
  return {
    ...mutation,
    mutate: (options) => mutation.mutate({ ...options, actorId: currentActor() }),
  }
}
