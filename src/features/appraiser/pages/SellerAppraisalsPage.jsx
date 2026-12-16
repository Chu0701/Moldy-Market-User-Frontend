import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Clock3, Plus, Search, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'

import { ImageWithFallback } from '@/components/common/ImageWithFallback'
import { useConfirm } from '@/components/confirmation/confirmContext'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { useToast } from '@/components/feedback/toastContext'
import { Button } from '@/components/ui/button'
import { AppraisalActionMenu } from '@/features/appraiser/components/AppraisalActionMenu'
import { AppraiserStatusBadge } from '@/features/appraiser/components/AppraiserStatusBadge'
import { useCurrentTime } from '@/features/appraiser/hooks/useCurrentTime'
import {
  useCancelSellerRequest,
  useCreateSellerRequest,
  useSellerAssignments,
  useSellerRequests,
} from '@/features/appraiser/hooks/useSellerAppraisals'
import {
  computePriceDelta,
  formatCountdown,
  formatShortCode,
  formatVndInput,
  parseVndInput,
  resolveEffectiveStatus,
  toSafeHttpUrl,
} from '@/features/appraiser/utils/appraisalLifecycle'
import { formatLocalDate, formatVnd } from '@/features/appraiser/utils/formatters'

function isDeadlineInPast(timestamp) {
  return timestamp <= Date.now()
}
import { useSession } from '@/features/auth/hooks/useSession'
import { cn } from '@/lib/utils'
import { getProductMediaUrls } from '@/features/products/utils/productMedia'
import { getMyStoreProducts } from '@/services/products/productService'

const STATUS_FILTERS = ['ALL', 'AWAITING_REVIEW', 'IN_PROGRESS', 'OPEN', 'COMPLETED', 'CANCELLED']

function matchesStatusFilter(effectiveStatus, filter) {
  if (filter === 'ALL') return true
  if (filter === 'IN_PROGRESS') {
    return ['ASSIGNED', 'IN_PROGRESS', 'REVISION_REQUESTED'].includes(effectiveStatus)
  }
  if (filter === 'CANCELLED') {
    return ['CANCELLED', 'EXPIRED'].includes(effectiveStatus)
  }
  return effectiveStatus === filter
}

export function SellerAppraisalsPage() {
  const { t, i18n } = useTranslation()
  const { profileQuery } = useSession()
  const userId = profileQuery.data?.id
  const { confirm } = useConfirm()
  const { pushToast } = useToast()

  const [page, setPage] = useState(1)
  const [assignmentPage, setAssignmentPage] = useState(1)
  const [searchParams] = useSearchParams()
  const showAssignments = searchParams.get('tab') === 'assignments'
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [searchTerm, setSearchTerm] = useState('')
  const [showExistingForm, setShowExistingForm] = useState(false)
  const [selectedListingId, setSelectedListingId] = useState('')
  const [expectedPriceDisplay, setExpectedPriceDisplay] = useState('')

  const now = useCurrentTime()
  const query = useSellerRequests(userId, page)
  const assignments = useSellerAssignments(userId, assignmentPage)
  const myProductsQuery = useQuery({
    queryKey: ['products', 'store-mine-for-appraisal', userId],
    queryFn: ({ signal }) => getMyStoreProducts({ page: 1, size: 50, signal }),
    enabled: Boolean(userId && showExistingForm),
    retry: false,
  })

  const create = useCreateSellerRequest(userId)
  const cancel = useCancelSellerRequest(userId)
  const [error, setError] = useState('')

  const requestsById = new Map((query.data?.items ?? []).map((request) => [request.id, request]))
  const eligibleProducts = (myProductsQuery.data?.items ?? []).filter((item) =>
    ['ACTIVE', 'HIDDEN'].includes(item.status),
  )

  async function submitExistingRequest(event) {
    event.preventDefault()
    const form = event.currentTarget
    setError('')
    const data = new FormData(form)
    const listingId = String(data.get('listingId') ?? '').trim()
    const parsedPrice = parseVndInput(expectedPriceDisplay)
    const deadline = new Date(String(data.get('deadline')))

    if (!eligibleProducts.some((product) => product.id === listingId)) {
      setError(t('sellerAppraisals.listingIdError'))
      return
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 1000) {
      setError(t('appraiser.validation.assessedValueMin'))
      return
    }
    if (!Number.isFinite(deadline.getTime()) || isDeadlineInPast(deadline.getTime())) {
      setError(t('sellerAppraisals.deadlineError'))
      return
    }

    const payload = {
      listingId,
      description: String(data.get('description') ?? '').trim(),
      expectedPrice: parsedPrice,
      deadline: deadline.toISOString(),
    }

    try {
      await create.mutateAsync(payload)
      form.reset()
      setSelectedListingId('')
      setExpectedPriceDisplay('')
      setShowExistingForm(false)
      pushToast(t('sellerAppraisals.created'), 'success')
    } catch {
      setError(t('sellerAppraisals.saveError'))
    }
  }

  async function confirmCancelRequest(request) {
    const label = request.listing?.title || formatShortCode(request.id)
    const accepted = await confirm({
      title: t('sellerAppraisals.cancelConfirmTitle'),
      description: t('sellerAppraisals.cancelConfirmDescription'),
      targetLabel: label,
      severity: 'danger',
      confirmText: t('sellerAppraisals.cancelAction'),
      onConfirm: () => cancel.mutateAsync({ requestId: request.id }),
      getErrorMessage: () => t('sellerAppraisals.saveError'),
    })
    if (accepted) {
      pushToast(t('sellerAppraisals.cancelled'), 'success')
    }
  }

  const normalizedQuery = searchTerm.trim().toLowerCase()

  const requestItems = (query.data?.items ?? []).map((request) => {
    const effectiveStatus = resolveEffectiveStatus({
      requestStatus: request.status,
      assignmentStatus: request.assignmentStatus,
      latestReportStatus: request.latestReportStatus,
    })
    const thumb =
      getProductMediaUrls(request.listing)[0] ||
      toSafeHttpUrl(request.listingThumbnailUrl || request.thumbnailUrl)
    const title = request.listing?.title || request.description || t('sellerAppraisals.title')
    const shortCode = formatShortCode(request.id)
    return {
      kind: 'request',
      raw: request,
      id: request.id,
      shortCode,
      title,
      thumb,
      effectiveStatus,
      assignmentId: request.assignmentId,
      appraiserName: request.appraiserName,
      expectedPrice: request.expectedPrice,
      assessedValue: request.latestAssessedValue,
      deadline: request.deadline,
      createdAt: request.createdAt,
      agreedFee: null,
      isDirectClaim: Boolean(request.listing?.pendingAppraisal),
      detailHref: request.assignmentId
        ? `/appraisals/assignments/${encodeURIComponent(request.assignmentId)}`
        : `/appraisals/requests/${encodeURIComponent(request.id)}`,
      canCancel: request.status === 'OPEN',
    }
  })

  const assignmentItems = (assignments.data?.items ?? []).map((assignment) => {
    const linkedRequest = requestsById.get(assignment.appraisalRequestId)
    const effectiveStatus = resolveEffectiveStatus({
      requestStatus: linkedRequest?.status,
      assignmentStatus: assignment.status,
      latestReportStatus: assignment.latestReportStatus,
    })
    const thumb =
      toSafeHttpUrl(assignment.listingThumbnailUrl) ||
      (linkedRequest?.listing ? getProductMediaUrls(linkedRequest.listing)[0] : null)
    const title =
      assignment.listingTitle ||
      linkedRequest?.listing?.title ||
      linkedRequest?.description ||
      t('sellerAppraisals.assignment')
    const shortCode = formatShortCode(assignment.id)
    return {
      kind: 'assignment',
      raw: assignment,
      id: assignment.id,
      shortCode,
      title,
      thumb,
      effectiveStatus,
      assignmentId: assignment.id,
      appraiserName: assignment.appraiserName,
      expectedPrice: assignment.expectedPrice ?? linkedRequest?.expectedPrice,
      assessedValue: assignment.latestAssessedValue,
      deadline: assignment.requestDeadline ?? linkedRequest?.deadline,
      createdAt: assignment.assignedAt,
      agreedFee: assignment.agreedFee,
      isDirectClaim: assignment.sourceType === 'DIRECT_CLAIM',
      detailHref: `/appraisals/assignments/${encodeURIComponent(assignment.id)}`,
      canCancel: false,
    }
  })

  const activeItems = showAssignments ? assignmentItems : requestItems
  const awaitingCount = activeItems.filter(
    (item) => item.effectiveStatus === 'AWAITING_REVIEW',
  ).length

  const filteredItems = activeItems.filter((item) => {
    if (!matchesStatusFilter(item.effectiveStatus, statusFilter)) return false
    if (!normalizedQuery) return true
    return (
      item.title.toLowerCase().includes(normalizedQuery) ||
      item.shortCode.toLowerCase().includes(normalizedQuery) ||
      (item.appraiserName && item.appraiserName.toLowerCase().includes(normalizedQuery))
    )
  })

  const shouldPinUrgent = statusFilter === 'ALL' && !normalizedQuery
  const urgentItems = shouldPinUrgent
    ? filteredItems.filter((item) => item.effectiveStatus === 'AWAITING_REVIEW')
    : []
  const standardItems = shouldPinUrgent
    ? filteredItems.filter((item) => item.effectiveStatus !== 'AWAITING_REVIEW')
    : filteredItems

  const activeQuery = showAssignments ? assignments : query
  const currentPage = showAssignments ? assignmentPage : page
  const setCurrentPage = showAssignments ? setAssignmentPage : setPage

  function renderItemCard(item, urgent = false) {
    const delta = computePriceDelta(item.expectedPrice, item.assessedValue)
    const countdown = item.deadline ? formatCountdown(item.deadline, now, t) : ''
    const isActionRequired = item.effectiveStatus === 'AWAITING_REVIEW'

    return (
      <article key={item.id} className={urgent ? 'appraisal-urgent-row' : 'appraisal-list-row'}>
        <div className="flex min-w-0 flex-1 items-start gap-3.5">
          <ImageWithFallback
            src={item.thumb}
            alt={item.title}
            compact
            className="size-16 shrink-0 rounded-lg border border-border"
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <AppraiserStatusBadge domain="lifecycle" status={item.effectiveStatus} />
              <span className="font-mono text-xs text-muted-foreground">{item.shortCode}</span>
              {item.createdAt && (
                <span className="text-xs text-muted-foreground">
                  {formatLocalDate(item.createdAt, i18n.language)}
                </span>
              )}
            </div>

            <h2 className="line-clamp-2 text-base font-semibold break-words text-foreground">
              {item.title}
            </h2>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              {item.assessedValue != null && item.expectedPrice != null ? (
                <span className="inline-flex flex-wrap items-center gap-1.5 tabular-nums">
                  <span className="text-muted-foreground">
                    {formatVnd(item.expectedPrice, i18n.language)}
                  </span>
                  <ArrowRight aria-hidden="true" className="size-3.5 text-muted-foreground" />
                  <span className="font-semibold text-foreground">
                    {formatVnd(item.assessedValue, i18n.language)}
                  </span>
                  {delta && delta.direction !== 'same' && (
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-xs font-semibold',
                        delta.severity === 'extreme' || delta.severity === 'warning'
                          ? 'bg-warning/15 text-warning'
                          : delta.direction === 'up'
                            ? 'bg-success/10 text-success'
                            : 'bg-muted text-foreground',
                      )}
                    >
                      {delta.roundedPercent > 0
                        ? `+${delta.roundedPercent}%`
                        : `${delta.roundedPercent}%`}
                    </span>
                  )}
                </span>
              ) : (
                item.expectedPrice != null && (
                  <span className="text-sm tabular-nums">
                    <span className="text-muted-foreground">
                      {t('sellerAppraisals.shopPriceLabel')}:{' '}
                    </span>
                    <span className="font-semibold text-foreground">
                      {formatVnd(item.expectedPrice, i18n.language)}
                    </span>
                  </span>
                )
              )}

              {item.appraiserName && (
                <span className="text-xs text-muted-foreground">
                  {t('sellerAppraisals.appraiserShort')}:{' '}
                  <strong className="font-medium text-foreground">{item.appraiserName}</strong>
                </span>
              )}

              {item.kind === 'assignment' && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  {item.isDirectClaim || Number(item.agreedFee) === 0
                    ? t('sellerAppraisals.directFreeFee')
                    : `${t('sellerAppraisals.agreedFee')}: ${formatVnd(item.agreedFee, i18n.language)}`}
                </span>
              )}

              {countdown && (
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock3 aria-hidden="true" className="size-3.5" />
                  {countdown}
                </span>
              )}
            </div>

            <p className="text-xs text-muted-foreground">
              {t(`appraiser.lifecycle.nextStep.${item.effectiveStatus}`)}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
          <Button
            asChild
            variant={isActionRequired ? 'default' : 'outline'}
            size="sm"
            className="min-h-10"
          >
            <Link to={item.detailHref}>
              {isActionRequired
                ? t('sellerAppraisals.reviewReportCta')
                : item.assignmentId
                  ? t('sellerAppraisals.viewAssignment')
                  : t('sellerAppraisals.view')}
            </Link>
          </Button>

          {item.canCancel && (
            <AppraisalActionMenu
              items={[
                {
                  label: t('sellerAppraisals.cancelAction'),
                  destructive: true,
                  disabled: cancel.isPending,
                  onSelect: () => void confirmCancelRequest(item.raw),
                },
              ]}
            />
          )}
        </div>
      </article>
    )
  }

  return (
    <section className="space-y-6" aria-labelledby="seller-appraisals-title">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
        <div className="min-w-0 space-y-1.5">
          <h1
            id="seller-appraisals-title"
            className="scroll-mt-24 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl"
          >
            {t('sellerAppraisals.title')}
          </h1>
          <p className="text-sm leading-6 text-muted-foreground">
            {t('sellerAppraisals.trackingDescription')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setShowExistingForm((current) => !current)}
          >
            <ShieldCheck aria-hidden="true" className="size-4" />
            <span>{t('sellerAppraisals.existingListingCta')}</span>
          </Button>
          <Button asChild>
            <Link to="/store/products/new">
              <Plus aria-hidden="true" className="size-4" />
              <span>{t('products.create.pageTitle')}</span>
            </Link>
          </Button>
        </div>
      </header>

      {showExistingForm && (
        <section
          aria-label={t('sellerAppraisals.existingListingCta')}
          className="rounded-xl border border-border bg-card p-5"
        >
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-foreground">
                {t('sellerAppraisals.existingListingCta')}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {t('sellerAppraisals.existingListingHint')}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowExistingForm(false)}
            >
              {t('actions.close')}
            </Button>
          </div>

          {error && (
            <p role="alert" className="appraisal-notice appraisal-notice-error mb-4">
              {error}
            </p>
          )}

          <form onSubmit={submitExistingRequest} className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm">
              <span className="font-medium text-foreground">
                {t('sellerAppraisals.selectMyProduct')}
              </span>
              <select
                name="listingId"
                required
                value={selectedListingId}
                disabled={
                  myProductsQuery.isPending || myProductsQuery.isError || !eligibleProducts.length
                }
                aria-describedby="appraisal-product-list-state"
                onChange={(event) => {
                  const chosen = eligibleProducts.find((item) => item.id === event.target.value)
                  setSelectedListingId(event.target.value)
                  if (chosen?.price && !expectedPriceDisplay) {
                    setExpectedPriceDisplay(formatVndInput(String(Math.round(chosen.price))))
                  }
                }}
                className="min-h-11 rounded-lg border border-input bg-background px-3 text-sm disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">{t('sellerAppraisals.selectMyProductPlaceholder')}</option>
                {eligibleProducts.map((product) => (
                  <option key={product.id} value={product.id}>
                    {product.title} · {formatVnd(product.price, i18n.language)}
                  </option>
                ))}
              </select>
              <span id="appraisal-product-list-state" className="text-xs text-muted-foreground">
                {myProductsQuery.isPending
                  ? t('sellerAppraisals.productsLoading')
                  : myProductsQuery.isError
                    ? t('sellerAppraisals.productsError')
                    : eligibleProducts.length === 0
                      ? t('sellerAppraisals.noEligibleProducts')
                      : t('sellerAppraisals.existingListingHint')}
              </span>
              {myProductsQuery.isError && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="justify-self-start"
                  disabled={myProductsQuery.isFetching}
                  onClick={() => void myProductsQuery.refetch()}
                >
                  {t('actions.retry')}
                </Button>
              )}
            </label>

            <label className="grid gap-1.5 text-sm">
              <span className="font-medium text-foreground">
                {t('sellerAppraisals.expectedPrice')}
              </span>
              <div className="relative flex items-center">
                <input
                  name="expectedPriceDisplay"
                  required
                  type="text"
                  inputMode="numeric"
                  value={expectedPriceDisplay}
                  onChange={(event) => setExpectedPriceDisplay(formatVndInput(event.target.value))}
                  placeholder="15.000.000"
                  className="min-h-11 w-full rounded-lg border border-input bg-background pr-10 pl-3 tabular-nums"
                />
                <span className="pointer-events-none absolute right-3 text-xs font-medium text-muted-foreground">
                  đ
                </span>
              </div>
            </label>

            <label className="grid gap-1.5 text-sm">
              <span className="font-medium text-foreground">{t('sellerAppraisals.deadline')}</span>
              <input
                name="deadline"
                required
                type="datetime-local"
                min={now ? new Date(now + 60000).toISOString().slice(0, 16) : undefined}
                className="min-h-11 rounded-lg border border-input bg-background px-3"
              />
            </label>

            <label className="grid gap-1.5 text-sm sm:col-span-2">
              <span className="font-medium text-foreground">
                {t('sellerAppraisals.requestDescription')}
              </span>
              <textarea
                name="description"
                required
                minLength={10}
                maxLength={5000}
                rows={3}
                className="rounded-lg border border-input bg-background p-3"
              />
            </label>

            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Button
                disabled={
                  create.isPending ||
                  myProductsQuery.isPending ||
                  myProductsQuery.isError ||
                  eligibleProducts.length === 0 ||
                  !selectedListingId
                }
                className="min-h-11"
              >
                {create.isPending ? t('sellerAppraisals.saving') : t('sellerAppraisals.create')}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => setShowExistingForm(false)}
              >
                {t('actions.cancel')}
              </Button>
            </div>
          </form>
        </section>
      )}

      <nav aria-label={t('sellerAppraisals.title')} className="appraisal-tabs">
        <Link
          to="/appraisals"
          aria-current={!showAssignments ? 'page' : undefined}
          onClick={() => setStatusFilter('ALL')}
        >
          {t('sellerAppraisals.myRequests')}
        </Link>
        <Link
          to="/appraisals?tab=assignments"
          aria-current={showAssignments ? 'page' : undefined}
          onClick={() => setStatusFilter('ALL')}
        >
          {t('sellerAppraisals.reportsTab')}
        </Link>
      </nav>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label={t('sellerAppraisals.filterLabel')}
          className="flex flex-wrap gap-1.5"
        >
          {STATUS_FILTERS.map((filterKey) => {
            const active = statusFilter === filterKey
            return (
              <button
                key={filterKey}
                type="button"
                aria-pressed={active}
                onClick={() => setStatusFilter(filterKey)}
                className={cn(
                  'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors',
                  active
                    ? 'border-foreground bg-foreground text-background'
                    : 'border-border bg-card text-muted-foreground hover:text-foreground',
                )}
              >
                <span>{t(`sellerAppraisals.filters.${filterKey}`)}</span>
                {filterKey === 'AWAITING_REVIEW' && awaitingCount > 0 && (
                  <span
                    className={cn(
                      'rounded-full px-1.5 py-0.2 text-[11px] font-semibold tabular-nums',
                      active ? 'bg-background text-foreground' : 'bg-warning/15 text-warning',
                    )}
                  >
                    {awaitingCount}
                  </span>
                )}
              </button>
            )
          })}
        </div>

        <label className="relative block w-full sm:w-72 md:w-80">
          <span className="sr-only">{t('sellerAppraisals.searchPlaceholder')}</span>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder={t('sellerAppraisals.searchPlaceholder')}
            className="min-h-9 w-full text-ellipsis rounded-lg border border-input bg-background pr-3 pl-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>
      </div>

      {activeQuery.isPending ? (
        <div role="status" aria-label={t('sellerAppraisals.loading')} className="space-y-3">
          {[0, 1, 2].map((index) => (
            <div key={index} className="skeleton-shimmer h-28 w-full rounded-xl" />
          ))}
        </div>
      ) : activeQuery.isError ? (
        <ErrorState
          title={t('sellerAppraisals.loadError')}
          description={t('sellerAppraisals.loadErrorDescription')}
          onRetry={() => void activeQuery.refetch()}
          isRetrying={activeQuery.isFetching}
        />
      ) : activeItems.length === 0 && currentPage === 1 ? (
        <EmptyState
          title={
            showAssignments ? t('sellerAppraisals.noAssignments') : t('sellerAppraisals.emptyTitle')
          }
          description={
            showAssignments
              ? t('sellerAppraisals.noAssignmentsDescription')
              : t('sellerAppraisals.startFromListing')
          }
        />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          title={t('sellerAppraisals.noMatchesTitle')}
          description={t('sellerAppraisals.noMatchesDescription')}
        />
      ) : (
        <div className="space-y-4">
          {urgentItems.length > 0 && (
            <section
              className="appraisal-urgent-section"
              aria-label={t('sellerAppraisals.urgentTitle')}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <span className="size-2 rounded-full bg-warning" aria-hidden="true" />
                  <span>{t('sellerAppraisals.urgentTitle')}</span>
                  <span className="rounded-full bg-warning/15 px-2 py-0.5 text-xs font-semibold text-warning tabular-nums">
                    {urgentItems.length}
                  </span>
                </h2>
              </div>
              <div className="space-y-2.5">
                {urgentItems.map((item) => renderItemCard(item, true))}
              </div>
            </section>
          )}

          {standardItems.length > 0 && (
            <div className="space-y-3">
              {standardItems.map((item) => renderItemCard(item, false))}
            </div>
          )}

          {(activeQuery.data.totalPages > 1 || currentPage > 1) && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
              <Button
                variant="outline"
                disabled={currentPage <= 1 || activeQuery.isFetching}
                onClick={() => setCurrentPage((value) => value - 1)}
              >
                {t('appraiser.pagination.previous')}
              </Button>
              <span className="text-sm tabular-nums">
                {currentPage}/{Math.max(activeQuery.data.totalPages, currentPage)}
              </span>
              <Button
                variant="outline"
                disabled={!activeQuery.data.hasNext || activeQuery.isFetching}
                onClick={() => setCurrentPage((value) => value + 1)}
              >
                {t('appraiser.pagination.next')}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
