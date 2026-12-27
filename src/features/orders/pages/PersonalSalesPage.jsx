import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { ProductPrice } from '@/components/common/ProductPrice'
import { ErrorState } from '@/components/feedback/ErrorState'
import { ForbiddenState } from '@/components/feedback/ForbiddenState'
import { Button } from '@/components/ui/button'
import { meQueryKey, useSession } from '@/features/auth/hooks/useSession'
import { ConfirmStoreOrderButton } from '@/features/orders/components/ConfirmStoreOrderButton'
import { ConfirmationDeadline } from '@/features/orders/components/ConfirmationDeadline'
import { OrderDate } from '@/features/orders/components/OrderDate'
import { isStoreOrderConfirmable } from '@/features/orders/storeOrdersState'
import { getAccessToken } from '@/lib/tokenStorage'
import { ApiError } from '@/services/api/ApiError'
import { getPersonalSales, confirmStoreOrder } from '@/services/orders/storeOrderService'

export function PersonalSalesPage() {
  const { t } = useTranslation()
  const { profileQuery } = useSession()
  const sellerId = profileQuery.data?.id
  const client = useQueryClient()
  const [page, setPage] = useState(1)
  const key = ['orders', 'personal-sales', sellerId]
  const list = useQuery({
    queryKey: [...key, page],
    queryFn: ({ signal }) => getPersonalSales({ sellerId, page, signal }),
    enabled: Boolean(sellerId),
    retry: false,
  })
  const mutation = useMutation({
    retry: false,
    mutationFn: ({ orderId }) => {
      const order = client.getQueryData([...key, page])?.items?.find((o) => o.id === orderId)
      if (
        !getAccessToken() ||
        client.getQueryData(meQueryKey)?.id !== sellerId ||
        !order ||
        order.sellerId !== sellerId ||
        order.storeId != null ||
        !isStoreOrderConfirmable(order)
      ) {
        throw new ApiError({ status: 403, code: 'ACCESS_DENIED', message: 'Invalid personal sale' })
      }
      return confirmStoreOrder({ orderId })
    },
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  })
  if (list.error?.status === 403) return <ForbiddenState />
  return (
    <section className="orders-page space-y-4" aria-labelledby="personal-sales-heading">
      <Link className="text-sm underline" to="/orders">
        {t('orders.backToOrders')}
      </Link>
      <h1 className="text-2xl font-semibold" id="personal-sales-heading">
        {t('orders.personalSales')}
      </h1>
      {list.isPending ? (
        <p role="status">{t('orders.salesLoading')}</p>
      ) : list.isError ? (
        <ErrorState
          title={t('orders.salesError')}
          description={t('feedback.checkBack')}
          onRetry={() => void list.refetch()}
          isRetrying={list.isFetching}
        />
      ) : (
        <>
          {!list.data.items.length && <p>{t('orders.noSales')}</p>}
          {list.data.items.map((order) => (
            <article key={order.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">{order.orderCode}</h2>
                <OrderDate value={order.createdAt} />
                <ConfirmationDeadline order={order} />
              </div>
              <ul className="my-3 text-sm">
                {order.items.map((item) => (
                  <li key={item.id}>
                    {item.productName} × {item.quantity}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <ProductPrice value={order.totalAmount} /> ·{' '}
                  {order.paymentMethod === 'COD' ? 'COD' : t('orders.onlinePaid')}
                </span>
                <ConfirmStoreOrderButton
                  order={order}
                  canConfirm
                  disabled={list.isFetching}
                  mutation={{
                    ...mutation,
                    confirmOrder: (orderId) => mutation.mutateAsync({ orderId }),
                  }}
                />
              </div>
            </article>
          ))}
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              disabled={page === 1 || mutation.isPending}
              onClick={() => setPage(page - 1)}
            >
              {t('orders.salesPrev')}
            </Button>
            <Button
              variant="outline"
              disabled={!list.data.hasNext || mutation.isPending}
              onClick={() => setPage(page + 1)}
            >
              {t('orders.salesNext')}
            </Button>
          </div>
        </>
      )}
    </section>
  )
}
