import { Fragment, useMemo, useState } from 'react'
import { ArrowLeft, RefreshCw } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { PaginationBar } from '@/components/common/PaginationBar'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { ForbiddenState } from '@/components/feedback/ForbiddenState'
import { Button } from '@/components/ui/button'
import { SellerCancellationDialog } from '@/features/orders/components/SellerCancellationDialog'
import { StoreOrderCard } from '@/features/orders/components/StoreOrderCard'
import { StoreOrderDetailDrawer } from '@/features/orders/components/StoreOrderDetailDrawer'
import { useConfirmStoreOrder } from '@/features/orders/hooks/useConfirmStoreOrder'
import { useStoreOrders } from '@/features/orders/hooks/useStoreOrders'
import { getStoreOrderConfirmErrorKey } from '@/features/orders/storeOrdersState'
import { cn } from '@/lib/utils'

const statusTabs = [
  { status: '', labelKey: 'storeOrders.tabs.all' },
  { status: 'PENDING_CONFIRMED', labelKey: 'storeOrders.tabs.needsAction' },
  { status: 'CONFIRMED', labelKey: 'orders.statuses.confirmed' },
  { status: 'SHIPPING', labelKey: 'orders.statuses.shipping' },
  { status: 'COMPLETED', labelKey: 'orders.statuses.completed' },
  { status: 'CANCELLED', labelKey: 'orders.statuses.cancelled' },
  { status: 'DISPUTED', labelKey: 'orders.statuses.disputed' },
]

function getDayGroupKey(isoValue, nowMs) {
  const ts = Date.parse(isoValue ?? '')
  if (!Number.isFinite(ts)) return 'older'
  const now = new Date(nowMs)
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const startOfYesterday = startOfToday - 86_400_000
  const startOfWeek = startOfToday - 6 * 86_400_000

  if (ts >= startOfToday) return 'today'
  if (ts >= startOfYesterday) return 'yesterday'
  if (ts >= startOfWeek) return 'thisWeek'
  return 'older'
}

export function StoreOrdersPage() {
  const { t } = useTranslation()
  const state = useStoreOrders()
  const { userId, profileQuery, ownerQuery, staffQuery, access, params, query, queryKey } = state
  const accessQuery = access.kind === 'staff' ? staffQuery : ownerQuery
  const actions = useConfirmStoreOrder({ userId, storeId: access.storeId, queryKey })

  const [cancelId, setCancelId] = useState(null)
  const confirmation = { ...actions, requestCancellation: access.canCancel ? setCancelId : null }
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const [referenceNow] = useState(() => Date.now())

  const rawItems = useMemo(() => query.data?.items ?? [], [query.data?.items])

  const orderedItems = rawItems

  const selectedOrder = useMemo(
    () => (selectedOrderId ? (rawItems.find((item) => item.id === selectedOrderId) ?? null) : null),
    [rawItems, selectedOrderId],
  )

  const groupedSections = useMemo(() => {
    const sections = []

    for (const order of orderedItems) {
      const bucket = getDayGroupKey(order.createdAt, referenceNow)
      const last = sections[sections.length - 1]
      if (last && last.bucket === bucket) {
        last.orders.push(order)
      } else {
        sections.push({ bucket, orders: [order] })
      }
    }
    return sections
  }, [orderedItems, referenceNow])

  const showGroupHeaders = groupedSections.length > 1

  async function refresh() {
    const result = await query.refetch()
    if (!result.isError) confirmation.reset()
  }

  if (profileQuery.isPending || (['owner', 'staff'].includes(access.kind) && accessQuery.isPending))
    return <p role="status">{t('storeOrders.loading')}</p>
  if (['owner', 'staff'].includes(access.kind) && accessQuery.isError) {
    return [403, 404].includes(accessQuery.error?.status) ? (
      <ForbiddenState />
    ) : (
      <ErrorState
        title={t('stores.loadError')}
        description={t('feedback.checkBack')}
        onRetry={() => void accessQuery.refetch()}
        isRetrying={accessQuery.isFetching}
      />
    )
  }
  if (access.kind === 'owner' && ownerQuery.data === null)
    return (
      <div className="flex w-full min-w-0 flex-col gap-5 pt-2">
        <EmptyState
          title={t('storeOrders.noStore')}
          description={t('storeOrders.noStoreDescription')}
        />
        <Link to="/open-store" className="underline underline-offset-4">
          {t('stores.open.title')}
        </Link>
      </div>
    )
  if (!access.canRead || [403, 404].includes(query.error?.status)) return <ForbiddenState />
  if (!params.valid)
    return (
      <section className="flex w-full min-w-0 flex-col gap-5 pt-2">
        <EmptyState
          title={t('storeOrders.invalidFilters')}
          description={t('storeOrders.invalidFiltersDescription')}
        />
        <Link to="/store/orders" className="underline underline-offset-4">
          {t('storeOrders.resetFilters')}
        </Link>
      </section>
    )

  const busy = query.isFetching || confirmation.isPending

  let content
  if (query.isPending) {
    content = (
      <div className="space-y-2.5" aria-busy="true">
        <p role="status" className="text-sm text-muted-foreground">
          {t('storeOrders.loading')}
        </p>
        {[0, 1, 2, 3].map((index) => (
          <div
            key={index}
            aria-hidden="true"
            className="rounded-xl border border-border bg-card p-3.5"
          >
            <div className="skeleton-shimmer h-10 w-full rounded-lg" />
          </div>
        ))}
      </div>
    )
  } else if (query.isError) {
    content = (
      <ErrorState
        title={t('storeOrders.loadError')}
        description={t('feedback.checkBack')}
        onRetry={() => void refresh()}
        isRetrying={query.isFetching}
      />
    )
  } else if (orderedItems.length === 0) {
    content = (
      <div className="space-y-3">
        <EmptyState
          title={t('storeOrders.empty')}
          description={t('storeOrders.emptyDescription')}
        />
        {params.status && (
          <div>
            <Button type="button" variant="outline" size="sm" onClick={state.clearFilters}>
              {t('storeOrders.resetFilters')}
            </Button>
          </div>
        )}
      </div>
    )
  } else {
    content = (
      <div className="w-full min-w-0 lg:overflow-hidden lg:rounded-xl lg:border lg:border-border lg:bg-card">
        {/* Desktop table header — fixed columns + sole flexible Product column, zero horizontal scroll */}
        <div
          aria-hidden="true"
          className="hidden border-b border-border bg-surface-subtle/80 px-4 py-2.5 text-xs font-medium text-muted-foreground lg:grid lg:grid-cols-[116px_minmax(0,1fr)_104px_104px_134px_172px] lg:items-center lg:gap-x-3"
        >
          <span className="whitespace-nowrap">{t('storeOrders.columns.order')}</span>
          <span className="pr-3 whitespace-nowrap">{t('storeOrders.columns.product')}</span>
          <span className="whitespace-nowrap">{t('storeOrders.columns.buyer')}</span>
          <span className="pr-2 text-right whitespace-nowrap">
            {t('storeOrders.columns.total')}
          </span>
          <span className="whitespace-nowrap">{t('storeOrders.columns.status')}</span>
          <span className="text-right whitespace-nowrap">{t('storeOrders.columns.action')}</span>
        </div>

        <ul className="space-y-3 lg:space-y-0" aria-label={t('storeOrders.listLabel')}>
          {groupedSections.map((section) => (
            <Fragment key={section.bucket}>
              {showGroupHeaders && (
                <li
                  role="presentation"
                  className={cn(
                    'pt-2 text-xs font-semibold text-muted-foreground lg:border-b lg:border-border lg:bg-surface-subtle/50 lg:px-4 lg:py-1.5',
                  )}
                >
                  {t('storeOrders.dayGroups.' + section.bucket)}
                </li>
              )}
              {section.orders.map((order) => (
                <li key={order.id}>
                  <StoreOrderCard
                    order={order}
                    mutation={confirmation}
                    canConfirm={access.canConfirm}
                    disabled={busy}
                    onOpenDetail={(id) => setSelectedOrderId(id)}
                  />
                </li>
              ))}
            </Fragment>
          ))}
        </ul>
      </div>
    )
  }

  return (
    <section
      className="flex w-full min-w-0 flex-col gap-5 pt-2"
      aria-labelledby="store-orders-title"
    >
      <div className="order-heading">
        <div className="grid gap-1.5">
          <Link
            to="/store"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            <ArrowLeft aria-hidden="true" className="size-3.5" />
            <span>{t('storeOrders.back')}</span>
          </Link>
          <h1
            id="store-orders-title"
            className="scroll-mt-24 text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            {t('storeOrders.title')}
          </h1>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9.5"
          onClick={() => void refresh()}
          disabled={busy}
        >
          <RefreshCw
            aria-hidden="true"
            className={query.isFetching ? 'size-4 animate-spin' : 'size-4'}
          />
          <span>{t('storeOrders.refresh')}</span>
        </Button>
      </div>

      {/* Unified underline tabs — hidden scrollbar, zero vertical overflow */}
      <div
        role="tablist"
        aria-label={t('storeOrders.status')}
        className="flex items-center gap-1 overflow-x-auto overflow-y-hidden border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {statusTabs.map((tab) => {
          const active = params.status === tab.status
          return (
            <button
              key={tab.status || 'ALL'}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={busy}
              onClick={() => state.changeStatus(tab.status)}
              className={cn(
                'inline-flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
                active
                  ? 'border-foreground font-semibold text-foreground'
                  : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
              )}
            >
              <span>{t(tab.labelKey)}</span>
            </button>
          )
        })}
      </div>

      {confirmation.error && !confirmation.variables?.cancellation && (
        <p role="alert" className="checkout-error">
          {t(getStoreOrderConfirmErrorKey(confirmation.error))}
        </p>
      )}

      {content}

      {query.isSuccess && (query.data.page > 1 || query.data.hasNext) && (
        <PaginationBar
          page={query.data.page}
          hasNext={query.data.hasNext}
          totalElements={query.data.totalElements}
          disabled={busy}
          onPageChange={state.changePage}
        />
      )}

      {access.canCancel && cancelId && (
        <SellerCancellationDialog
          order={rawItems.find((item) => item.id === cancelId)}
          mutation={actions}
          disabled={busy}
          onClose={() => setCancelId(null)}
        />
      )}
      <StoreOrderDetailDrawer
        order={selectedOrder}
        mutation={confirmation}
        canConfirm={access.canConfirm}
        disabled={busy}
        onClose={() => setSelectedOrderId(null)}
      />
    </section>
  )
}
