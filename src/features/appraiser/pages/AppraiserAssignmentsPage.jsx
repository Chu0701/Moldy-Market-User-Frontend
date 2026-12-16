import { ArrowLeft, ArrowRight, CalendarClock, ClipboardCheck, Clock3 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { ImageWithFallback } from '@/components/common/ImageWithFallback'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { ForbiddenState } from '@/components/feedback/ForbiddenState'
import { Button } from '@/components/ui/button'
import { AppraiserPageShell } from '@/features/appraiser/components/AppraiserPageShell'
import { AppraiserStatusBadge } from '@/features/appraiser/components/AppraiserStatusBadge'
import { useMyAppraisalAssignments } from '@/features/appraiser/hooks/useAppraiserData'
import { useCurrentTime } from '@/features/appraiser/hooks/useCurrentTime'
import {
  formatCountdown,
  formatShortCode,
  resolveEffectiveStatus,
  toSafeHttpUrl,
} from '@/features/appraiser/utils/appraisalLifecycle'
import { formatLocalDate, formatVnd } from '@/features/appraiser/utils/formatters'
import { useSession } from '@/features/auth/hooks/useSession'
import { cn } from '@/lib/utils'

const FILTERS = ['ALL', 'ACTION_NEEDED', 'AWAITING_REVIEW', 'COMPLETED', 'CANCELLED']

function matchesFilter(effectiveStatus, filter) {
  if (filter === 'ALL') return true
  if (filter === 'ACTION_NEEDED') {
    return ['ASSIGNED', 'IN_PROGRESS', 'REVISION_REQUESTED'].includes(effectiveStatus)
  }
  return effectiveStatus === filter
}

export function AppraiserAssignmentsPage() {
  const { t, i18n } = useTranslation()
  const { profileQuery } = useSession()
  const userId = profileQuery.data?.id
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState('ALL')
  const now = useCurrentTime()
  const assignmentsQuery = useMyAppraisalAssignments(userId, page)

  const rawItems = assignmentsQuery.data?.items ?? []
  const enrichedItems = rawItems.map((assignment) => {
    const effectiveStatus = resolveEffectiveStatus({
      assignmentStatus: assignment.status,
      latestReportStatus: assignment.latestReportStatus,
    })
    return { assignment, effectiveStatus }
  })
  const filtered = enrichedItems.filter(({ effectiveStatus }) =>
    matchesFilter(effectiveStatus, filter),
  )

  return (
    <AppraiserPageShell
      title={t('appraiser.assignments.title')}
      description={t('appraiser.assignments.description')}
    >
      <section className="space-y-5">
        {assignmentsQuery.isSuccess && rawItems.length > 0 && (
          <div
            className="flex flex-wrap gap-1.5"
            role="group"
            aria-label={t('appraiser.assignments.filterLabel')}
          >
            {FILTERS.map((key) => {
              const active = filter === key
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(key)}
                  className={cn(
                    'min-h-9 rounded-full border px-3 text-xs font-medium transition-colors',
                    active
                      ? 'border-foreground bg-foreground text-background'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground',
                  )}
                >
                  {t(`appraiser.assignments.filters.${key}`)}
                </button>
              )
            })}
          </div>
        )}

        {assignmentsQuery.isPending ? (
          <div role="status" className="grid gap-3" aria-label={t('appraiser.assignments.loading')}>
            {[0, 1, 2].map((item) => (
              <div key={item} className="skeleton-shimmer h-28 rounded-xl border border-border" />
            ))}
          </div>
        ) : assignmentsQuery.isError ? (
          assignmentsQuery.error?.status === 403 ? (
            <ForbiddenState />
          ) : (
            <ErrorState
              title={t('appraiser.assignments.errorTitle')}
              description={t('appraiser.assignments.errorDescription')}
              onRetry={() => void assignmentsQuery.refetch()}
              isRetrying={assignmentsQuery.isFetching}
            />
          )
        ) : rawItems.length === 0 ? (
          <EmptyState
            title={t('appraiser.assignments.emptyTitle')}
            description={t('appraiser.assignments.emptyDescription')}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={t('appraiser.assignments.noMatchesTitle')}
            description={t('appraiser.assignments.noMatchesDescription')}
          />
        ) : (
          <>
            <div className="grid gap-3">
              {filtered.map(({ assignment, effectiveStatus }) => {
                const isDirect = assignment.sourceType === 'DIRECT_CLAIM'
                const thumb = toSafeHttpUrl(assignment.listingThumbnailUrl)
                const title =
                  assignment.listingTitle ||
                  (isDirect
                    ? t('sellerAppraisals.assignment')
                    : t('appraiser.assignments.requestReference', {
                        id: formatShortCode(assignment.appraisalRequestId),
                      }))
                const countdown = assignment.requestDeadline
                  ? formatCountdown(assignment.requestDeadline, now, t)
                  : ''

                return (
                  <article key={assignment.id} className="appraisal-list-row">
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <ImageWithFallback
                        src={thumb}
                        alt={title}
                        compact
                        className="size-16 shrink-0 rounded-lg border border-border"
                      />
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <AppraiserStatusBadge domain="lifecycle" status={effectiveStatus} />
                          <span className="font-mono text-xs text-muted-foreground">
                            {formatShortCode(assignment.id)}
                          </span>
                        </div>
                        <h2 className="line-clamp-2 text-base font-semibold break-words">
                          {title}
                        </h2>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          {assignment.expectedPrice != null && (
                            <span className="tabular-nums">
                              {t('appraiser.listingFields.sellerExpectedPrice')}:{' '}
                              <strong className="font-semibold text-foreground">
                                {formatVnd(assignment.expectedPrice, i18n.language)}
                              </strong>
                            </span>
                          )}
                          <span>
                            {isDirect || Number(assignment.agreedFee) === 0
                              ? t('appraiser.assignmentDetail.directFreeFee')
                              : `${t('appraiser.assignmentDetail.agreedFee')}: ${formatVnd(assignment.agreedFee, i18n.language)}`}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock aria-hidden="true" className="size-3.5" />
                            {formatLocalDate(assignment.assignedAt, i18n.language)}
                          </span>
                          {countdown && (
                            <span className="inline-flex items-center gap-1 text-foreground">
                              <Clock3 aria-hidden="true" className="size-3.5" />
                              {countdown}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <Button
                      asChild
                      variant={
                        ['ASSIGNED', 'IN_PROGRESS', 'REVISION_REQUESTED'].includes(effectiveStatus)
                          ? 'default'
                          : 'outline'
                      }
                      className="min-h-10 shrink-0"
                    >
                      <Link to={`/appraiser/assignments/${encodeURIComponent(assignment.id)}`}>
                        <ClipboardCheck aria-hidden="true" className="size-4" />
                        {t('appraiser.assignments.viewDetail')}
                      </Link>
                    </Button>
                  </article>
                )
              })}
            </div>
            {assignmentsQuery.data.totalPages > 1 && (
              <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  {t('appraiser.queue.page', {
                    page: assignmentsQuery.data.page,
                    totalPages: assignmentsQuery.data.totalPages,
                  })}
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={page <= 1 || assignmentsQuery.isFetching}
                    onClick={() => setPage((value) => value - 1)}
                  >
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    {t('appraiser.pagination.previous')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!assignmentsQuery.data.hasNext || assignmentsQuery.isFetching}
                    onClick={() => setPage((value) => value + 1)}
                  >
                    {t('appraiser.pagination.next')}
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </AppraiserPageShell>
  )
}
