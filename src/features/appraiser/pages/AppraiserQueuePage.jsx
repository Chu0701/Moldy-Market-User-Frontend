import { ArrowLeft, ArrowRight, Clock3 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'

import { ImageWithFallback } from '@/components/common/ImageWithFallback'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { ForbiddenState } from '@/components/feedback/ForbiddenState'
import { Button } from '@/components/ui/button'
import { AppraiserPageShell } from '@/features/appraiser/components/AppraiserPageShell'
import { AppraiserUnavailableState } from '@/features/appraiser/components/AppraiserUnavailableState'
import { useOpenAppraisalRequests } from '@/features/appraiser/hooks/useAppraiserData'
import { useCurrentTime } from '@/features/appraiser/hooks/useCurrentTime'
import {
  formatCountdown,
  formatShortCode,
  toSafeHttpUrl,
} from '@/features/appraiser/utils/appraisalLifecycle'
import { formatLocalDate, formatVnd } from '@/features/appraiser/utils/formatters'
import { useSession } from '@/features/auth/hooks/useSession'

export function AppraiserQueuePage() {
  const { t, i18n } = useTranslation()
  const location = useLocation()
  const { profileQuery } = useSession()
  const userId = profileQuery.data?.id
  const [page, setPage] = useState(1)
  const now = useCurrentTime()
  const isPreview = location.pathname.startsWith('/__preview/')
  const requestsQuery = useOpenAppraisalRequests(userId, page, !isPreview)

  return (
    <AppraiserPageShell
      title={t('appraiser.queue.title')}
      description={t('appraiser.queue.description')}
    >
      <section className="space-y-5">
        {requestsQuery.isSuccess && requestsQuery.data.items.length > 0 && (
          <p className="text-sm text-muted-foreground">
            {t('appraiser.queue.total', { count: requestsQuery.data.totalElements })}
          </p>
        )}

        {isPreview ? (
          <AppraiserUnavailableState
            title={t('appraiser.queue.previewTitle')}
            description={t('appraiser.queue.previewDescription')}
          />
        ) : requestsQuery.isPending ? (
          <div role="status" className="grid gap-3" aria-label={t('appraiser.queue.loading')}>
            {[0, 1, 2].map((item) => (
              <div key={item} className="skeleton-shimmer h-32 rounded-xl border border-border" />
            ))}
          </div>
        ) : requestsQuery.isError ? (
          requestsQuery.error?.status === 403 ? (
            <ForbiddenState />
          ) : (
            <ErrorState
              title={t('appraiser.queue.errorTitle')}
              description={t('appraiser.queue.errorDescription')}
              onRetry={() => void requestsQuery.refetch()}
              isRetrying={requestsQuery.isFetching}
            />
          )
        ) : requestsQuery.data.items.length === 0 ? (
          <EmptyState
            title={t('appraiser.queue.emptyTitle')}
            description={t('appraiser.queue.emptyDescription')}
          />
        ) : (
          <>
            <div className="grid gap-3">
              {requestsQuery.data.items.map((request) => {
                const deadlinePassed =
                  request.deadline && now > 0 && new Date(request.deadline).getTime() < now
                const thumb =
                  toSafeHttpUrl(request.listing?.media?.[0]?.viewUrl) ||
                  toSafeHttpUrl(request.listing?.images?.[0])
                const title =
                  request.listing?.title ||
                  request.description ||
                  t('appraiser.queue.untitledRequest')

                return (
                  <article key={request.id} className="appraisal-list-row">
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <ImageWithFallback
                        src={thumb}
                        alt={title}
                        compact
                        className="size-16 shrink-0 rounded-lg border border-border"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <span className="font-mono">{formatShortCode(request.id)}</span>
                          {request.listing?.categoryName && (
                            <span>· {request.listing.categoryName}</span>
                          )}
                        </div>
                        <h2 className="mt-1 line-clamp-2 text-base font-semibold break-words">
                          {title}
                        </h2>
                        <dl className="appraisal-row-meta">
                          <div>
                            <dt className="text-xs text-muted-foreground">
                              {t('appraiser.queue.expectedPrice')}
                            </dt>
                            <dd className="mt-0.5 font-semibold tabular-nums">
                              {formatVnd(request.expectedPrice, i18n.language)}
                            </dd>
                          </div>
                          {request.listing?.referencePrice != null && (
                            <div>
                              <dt className="text-xs text-muted-foreground">
                                {t('appraiser.listingFields.referencePrice')}
                              </dt>
                              <dd className="mt-0.5 font-medium tabular-nums">
                                {formatVnd(request.listing.referencePrice, i18n.language)}
                              </dd>
                            </div>
                          )}
                          {request.deadline && (
                            <div>
                              <dt className="sr-only">{t('appraiser.queue.deadline')}</dt>
                              <dd
                                className={`inline-flex items-center gap-1.5 text-xs ${deadlinePassed ? 'text-destructive' : 'text-muted-foreground'}`}
                              >
                                <Clock3 aria-hidden="true" className="size-3.5" />
                                {deadlinePassed
                                  ? t('appraiser.queue.deadlinePassed')
                                  : formatCountdown(request.deadline, now, t) ||
                                    t('appraiser.queue.deadlineAt', {
                                      date: formatLocalDate(request.deadline, i18n.language),
                                    })}
                              </dd>
                            </div>
                          )}
                        </dl>
                      </div>
                    </div>
                    <Button asChild variant="outline" className="min-h-10 shrink-0">
                      <Link to={`/appraiser/requests/${encodeURIComponent(request.id)}`}>
                        {t('appraiser.queue.viewRequest')}
                        <ArrowRight aria-hidden="true" className="size-4" />
                      </Link>
                    </Button>
                  </article>
                )
              })}
            </div>

            {requestsQuery.data.totalPages > 1 && (
              <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-muted-foreground">
                  {t('appraiser.queue.page', {
                    page: requestsQuery.data.page,
                    totalPages: requestsQuery.data.totalPages,
                  })}
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={page <= 1 || requestsQuery.isFetching}
                    onClick={() => setPage((value) => Math.max(value - 1, 1))}
                  >
                    <ArrowLeft aria-hidden="true" className="size-4" />
                    {t('appraiser.pagination.previous')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!requestsQuery.data.hasNext || requestsQuery.isFetching}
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
