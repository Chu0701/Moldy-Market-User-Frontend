import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  MessageCircle,
} from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'

import { useConfirm } from '@/components/confirmation/confirmContext'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { ForbiddenState } from '@/components/feedback/ForbiddenState'
import { useToast } from '@/components/feedback/toastContext'
import { Button } from '@/components/ui/button'
import { AppraisalActionMenu } from '@/features/appraiser/components/AppraisalActionMenu'
import { AppraisalLifecycleStepper } from '@/features/appraiser/components/AppraisalLifecycleStepper'
import { AppraisalListingPreview } from '@/features/appraiser/components/AppraisalListingPreview'
import { AppraiserProfileCard } from '@/features/appraiser/components/AppraiserProfileCard'
import { AppraiserStatusBadge } from '@/features/appraiser/components/AppraiserStatusBadge'
import { EvidenceGallery } from '@/features/appraiser/components/EvidenceGallery'
import { RecommendationChoice } from '@/features/appraiser/components/RecommendationChoice'
import { StarRating } from '@/features/appraiser/components/StarRating'
import { StructuredAssessmentView } from '@/features/appraiser/components/StructuredAssessmentView'
import {
  useAppraisalAssignment,
  useAppraisalRequest,
} from '@/features/appraiser/hooks/useAppraiserData'
import { useCurrentTime } from '@/features/appraiser/hooks/useCurrentTime'
import {
  useAcceptSellerReport,
  useCancelSellerAssignment,
  useCreateSellerReview,
  useRejectSellerReport,
  useSellerAssignmentReview,
  useSellerReportHistory,
} from '@/features/appraiser/hooks/useSellerAppraisals'
import {
  computePriceDelta,
  formatCountdown,
  formatShortCode,
  resolveEffectiveStatus,
} from '@/features/appraiser/utils/appraisalLifecycle'
import { extractEvidenceCaptions } from '@/features/appraiser/utils/conditionChecklist'
import { formatLocalDate, formatVnd } from '@/features/appraiser/utils/formatters'
import { useSession } from '@/features/auth/hooks/useSession'
import { VerifiedAppraiserBadge } from '@/features/products/components/VerifiedAppraiserBadge'
import { cn } from '@/lib/utils'

export function SellerAppraisalAssignmentPage() {
  const { t, i18n } = useTranslation()
  const { assignmentId } = useParams()
  const { confirm } = useConfirm()
  const { pushToast } = useToast()
  const now = useCurrentTime()

  const { profileQuery } = useSession()
  const userId = profileQuery.data?.id
  const assignment = useAppraisalAssignment(userId, assignmentId)
  const request = useAppraisalRequest(userId, assignment.data?.appraisalRequestId)
  const reports = useSellerReportHistory(userId, assignmentId)
  const review = useSellerAssignmentReview(userId, assignmentId)
  const accept = useAcceptSellerReport(userId)
  const reject = useRejectSellerReport(userId)
  const cancelAssignment = useCancelSellerAssignment(userId)
  const createReview = useCreateSellerReview(userId)
  const [error, setError] = useState('')

  const publishesListing =
    assignment.data?.sourceType === 'DIRECT_CLAIM' || request.data?.listing?.pendingAppraisal

  async function handleAcceptReport(report) {
    setError('')
    const shopPrice = request.data?.expectedPrice ?? assignment.data?.expectedPrice ?? null
    const delta = computePriceDelta(shopPrice, report.assessedValue)
    const proposedText = formatVnd(report.assessedValue, i18n.language)
    const originalText = shopPrice != null ? formatVnd(shopPrice, i18n.language) : null
    const deltaText =
      delta && delta.direction !== 'same'
        ? `${delta.roundedPercent > 0 ? `+${delta.roundedPercent}%` : `${delta.roundedPercent}%`}`
        : '0%'

    const accepted = await confirm({
      title: t(
        publishesListing
          ? 'sellerAppraisals.acceptConfirmTitle'
          : 'sellerAppraisals.acceptReportConfirmTitle',
      ),
      targetLabel: request.data?.listing?.title || assignment.data?.listingTitle,
      description: publishesListing
        ? originalText
          ? t('sellerAppraisals.acceptConfirmDescriptionWithDiff', {
              oldPrice: originalText,
              newPrice: proposedText,
              delta: deltaText,
            })
          : t('sellerAppraisals.acceptConfirmDescriptionSingle', { newPrice: proposedText })
        : t('sellerAppraisals.acceptReportConfirmDescription'),
      severity:
        delta?.severity === 'warning' || delta?.severity === 'extreme' ? 'warning' : 'normal',
      confirmText: publishesListing
        ? t('sellerAppraisals.acceptAndPublish', { price: proposedText })
        : t('sellerAppraisals.acceptReport'),
      onConfirm: async () => {
        await accept.mutateAsync({ reportId: report.id })
        void reports.refetch()
        void assignment.refetch()
      },
      getErrorMessage: () => t('sellerAppraisals.saveError'),
    })

    if (accepted) {
      pushToast(
        t(publishesListing ? 'sellerAppraisals.priceAccepted' : 'sellerAppraisals.accepted'),
        'success',
      )
    }
  }

  async function handleRejectReport(report) {
    setError('')
    const accepted = await confirm({
      title: t(
        publishesListing
          ? 'sellerAppraisals.rejectConfirmTitle'
          : 'sellerAppraisals.reviseConfirmTitle',
      ),
      targetLabel: request.data?.listing?.title || assignment.data?.listingTitle,
      description: t(
        publishesListing
          ? 'sellerAppraisals.rejectConfirmDescription'
          : 'sellerAppraisals.reviseConfirmDescription',
      ),
      severity: 'warning',
      confirmText: t(
        publishesListing ? 'sellerAppraisals.rejectAndRequeue' : 'sellerAppraisals.rejectReport',
      ),
      requireReason: {
        label: t('sellerAppraisals.rejectionReason'),
        minLength: 10,
        maxLength: 2000,
      },
      onConfirm: async ({ reason }) => {
        await reject.mutateAsync({ reportId: report.id, rejectionReason: reason })
        void reports.refetch()
        void assignment.refetch()
      },
      getErrorMessage: () => t('sellerAppraisals.saveError'),
    })

    if (accepted) {
      pushToast(
        t(publishesListing ? 'sellerAppraisals.priceRejected' : 'sellerAppraisals.rejected'),
        'success',
      )
    }
  }

  async function handleCancelAndSelfPublish() {
    setError('')
    const accepted = await confirm({
      title: t('sellerAppraisals.selfPublishCancelTitle'),
      targetLabel: request.data?.listing?.title || assignment.data?.listingTitle,
      description: t('sellerAppraisals.selfPublishCancelDescription'),
      severity: 'danger',
      confirmText: t('sellerAppraisals.selfPublishCancelConfirm'),
      onConfirm: async () => {
        await cancelAssignment.mutateAsync({ assignmentId })
        void assignment.refetch()
      },
      getErrorMessage: () => t('sellerAppraisals.saveError'),
    })
    if (accepted) {
      pushToast(t('sellerAppraisals.selfPublishCancelled'), 'success')
    }
  }

  async function submitReview(event) {
    event.preventDefault()
    setError('')
    const form = event.currentTarget
    const data = new FormData(form)
    const payload = {
      rating: Number(data.get('rating')),
      accuracyScore: Number(data.get('accuracy')),
      professionalismScore: Number(data.get('professionalism')),
      communicationScore: Number(data.get('communication')),
      timelinessScore: Number(data.get('timeliness')),
      recommend: data.get('recommend') === 'on',
      comment: String(data.get('comment') ?? '').trim() || null,
    }
    try {
      await createReview.mutateAsync({ assignmentId, payload })
      pushToast(t('sellerAppraisals.reviewSaved'), 'success')
      void review.refetch()
      form.reset()
    } catch {
      setError(t('sellerAppraisals.saveError'))
      void review.refetch()
    }
  }

  if (assignment.isPending) {
    return (
      <div role="status" aria-label={t('sellerAppraisals.loading')} className="space-y-4">
        <div className="skeleton-shimmer h-20 rounded-xl" />
        <div className="skeleton-shimmer h-64 rounded-xl" />
      </div>
    )
  }

  if (assignment.isError) {
    return assignment.error?.status === 403 ? (
      <ForbiddenState />
    ) : (
      <ErrorState
        title={t('sellerAppraisals.loadError')}
        description={t('sellerAppraisals.loadErrorDescription')}
        onRetry={() => void assignment.refetch()}
        isRetrying={assignment.isFetching}
      />
    )
  }

  const assignmentData = assignment.data
  const reportList = reports.data ?? []
  const submitted = reportList.find((item) => item.status === 'SUBMITTED')
  const rejectionCount =
    assignmentData.rejectionCount ?? reportList.filter((item) => item.status === 'REJECTED').length
  const effectiveStatus = resolveEffectiveStatus({
    requestStatus: request.data?.status,
    assignmentStatus: assignmentData.status,
    latestReportStatus: reportList[0]?.status ?? assignmentData.latestReportStatus,
  })
  const shopExpectedPrice = request.data?.expectedPrice ?? assignmentData.expectedPrice ?? null
  const deadline = assignmentData.requestDeadline ?? request.data?.deadline ?? null
  const countdown = deadline ? formatCountdown(deadline, now, t) : ''
  const noExistingReview =
    (review.isSuccess && !review.data) || (review.isError && review.error?.status === 404)
  const canReview =
    assignmentData.status === 'COMPLETED' &&
    reportList.some((item) => item.status === 'ACCEPTED') &&
    noExistingReview
  const canCancelAssignment = ['ASSIGNED', 'IN_PROGRESS'].includes(assignmentData.status)

  return (
    <section className="space-y-6" aria-labelledby="seller-assignment-title">
      <div className="space-y-3 border-b border-border pb-5">
        <Link
          to="/appraisals"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-3.5" />
          <span>{t('sellerAppraisals.backToRequests')}</span>
        </Link>

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2">
            <h1
              id="seller-assignment-title"
              className="scroll-mt-24 text-2xl font-semibold tracking-tight break-words sm:text-3xl"
            >
              {request.data?.listing?.title ||
                assignmentData.listingTitle ||
                t('sellerAppraisals.assignment')}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <AppraiserStatusBadge domain="lifecycle" status={effectiveStatus} />
              <span className="font-mono">{formatShortCode(assignmentData.id)}</span>
              {assignmentData.assignedAt && (
                <time dateTime={assignmentData.assignedAt}>
                  {formatLocalDate(assignmentData.assignedAt, i18n.language)}
                </time>
              )}
              {countdown && effectiveStatus === 'AWAITING_REVIEW' && (
                <span className="inline-flex items-center gap-1 font-medium text-warning">
                  <Clock3 aria-hidden="true" className="size-3.5" />
                  {countdown}
                </span>
              )}
            </div>
          </div>

          {canCancelAssignment && (
            <AppraisalActionMenu
              items={[
                {
                  label: t('sellerAppraisals.selfPublishCancelAction'),
                  destructive: true,
                  disabled: cancelAssignment.isPending,
                  onSelect: () => void handleCancelAndSelfPublish(),
                },
              ]}
            />
          )}
        </header>
      </div>

      <AppraisalLifecycleStepper effectiveStatus={effectiveStatus} />

      {error && (
        <p role="alert" className="appraisal-notice appraisal-notice-error">
          {error}
        </p>
      )}

      {publishesListing && assignmentData.status === 'COMPLETED' && request.data?.listingId && (
        <section className="appraisal-notice appraisal-notice-success flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <CheckCircle2 aria-hidden="true" className="size-4 text-success" />
              <h2 className="text-sm font-semibold text-foreground">
                {t('sellerAppraisals.publishedSuccessTitle')}
              </h2>
              <VerifiedAppraiserBadge />
            </div>
            <p className="text-xs text-muted-foreground">
              {t('sellerAppraisals.publishedSuccessDescription')}
            </p>
          </div>
          <Button asChild size="sm">
            <Link to={`/products/${encodeURIComponent(request.data.listingId)}`}>
              {t('sellerAppraisals.viewPublishedListing')}
            </Link>
          </Button>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="min-w-0 space-y-5">
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-foreground">
                {t('sellerAppraisals.reports')}
              </h2>
              {rejectionCount > 0 && (
                <span className="text-xs font-medium text-muted-foreground">
                  {t('sellerAppraisals.rejectionCount', { count: rejectionCount })}
                </span>
              )}
            </div>

            {reports.isPending ? (
              <div role="status" className="skeleton-shimmer h-48 rounded-xl" />
            ) : reports.isError ? (
              <ErrorState
                title={t('sellerAppraisals.loadError')}
                description={t('sellerAppraisals.loadErrorDescription')}
                onRetry={() => void reports.refetch()}
                isRetrying={reports.isFetching}
              />
            ) : reportList.length === 0 ? (
              <EmptyState
                title={t('sellerAppraisals.noReport')}
                description={t('sellerAppraisals.noReportDescription')}
              />
            ) : (
              reportList.map((report) => {
                const { cleanDescription, captions } = extractEvidenceCaptions(report.description)
                const delta = computePriceDelta(shopExpectedPrice, report.assessedValue)
                const isLatestActionable =
                  report.status === 'SUBMITTED' && submitted?.id === report.id && rejectionCount < 3

                return (
                  <article
                    key={report.id}
                    className="space-y-5 rounded-xl border border-border bg-card p-5"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <AppraiserStatusBadge domain="report" status={report.status} />
                      <span className="text-xs text-muted-foreground">
                        {t('appraiser.assignmentDetail.revision', {
                          number: report.revisionNumber,
                        })}
                      </span>
                      <span className="ml-auto text-xs text-muted-foreground">
                        {formatLocalDate(report.submittedAt, i18n.language)}
                      </span>
                    </div>

                    <div className="appraisal-price-compare">
                      <div>
                        <p className="text-xs text-muted-foreground">
                          {t('sellerAppraisals.originalPrice')}
                        </p>
                        <p className="mt-1 text-lg font-medium text-muted-foreground tabular-nums">
                          {shopExpectedPrice != null
                            ? formatVnd(shopExpectedPrice, i18n.language)
                            : '—'}
                        </p>
                      </div>

                      <div className="hidden justify-center sm:flex">
                        <ArrowRight aria-hidden="true" className="size-5 text-muted-foreground" />
                      </div>

                      <div>
                        <p className="text-xs text-muted-foreground">
                          {t('sellerAppraisals.proposedPrice')}
                        </p>
                        <div className="mt-1 flex flex-wrap items-baseline gap-2">
                          <p className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                            {formatVnd(report.assessedValue, i18n.language)}
                          </p>
                          {delta && delta.direction !== 'same' && (
                            <span
                              className={cn(
                                'rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums',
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
                        </div>
                      </div>
                    </div>

                    {delta && (delta.severity === 'warning' || delta.severity === 'extreme') && (
                      <div
                        role="alert"
                        className="appraisal-notice appraisal-notice-warning flex items-start gap-2.5"
                      >
                        <AlertTriangle
                          aria-hidden="true"
                          className="mt-0.5 size-4 shrink-0 text-warning"
                        />
                        <p className="text-xs leading-5">
                          {t('sellerAppraisals.outlierNotice', {
                            percent:
                              delta.roundedPercent > 0
                                ? `+${delta.roundedPercent}%`
                                : `${delta.roundedPercent}%`,
                          })}
                        </p>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <h3 className="text-sm font-semibold text-foreground">
                        {t('appraiser.assignmentDetail.summaryLabel')}
                      </h3>
                      <p className="text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
                        {cleanDescription}
                      </p>
                    </div>

                    <StructuredAssessmentView conditionAssessment={report.conditionAssessment} />

                    {report.rejectionReason && (
                      <div className="appraisal-notice appraisal-notice-error">
                        <h3 className="text-xs font-semibold">
                          {t('appraiser.assignmentDetail.rejectionReason')}
                        </h3>
                        <p className="mt-1 text-sm leading-6 whitespace-pre-wrap">
                          {report.rejectionReason}
                        </p>
                      </div>
                    )}

                    <div className="space-y-2 border-t border-border pt-4">
                      <h3 className="text-sm font-semibold text-foreground">
                        {t('sellerAppraisals.evidenceTitle')}
                      </h3>
                      <EvidenceGallery
                        media={report.media}
                        imageUrls={report.imageUrls}
                        documentUrls={report.documentUrls}
                        captions={captions}
                        emptyText={t('sellerAppraisals.noEvidence')}
                      />
                    </div>

                    {isLatestActionable && (
                      <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
                        <Button
                          type="button"
                          className="h-auto min-h-11 whitespace-normal"
                          disabled={accept.isPending || reject.isPending}
                          onClick={() => void handleAcceptReport(report)}
                        >
                          {publishesListing
                            ? t('sellerAppraisals.acceptAndPublish', {
                                price: formatVnd(report.assessedValue, i18n.language),
                              })
                            : t('sellerAppraisals.acceptReport')}
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          className="min-h-11"
                          disabled={accept.isPending || reject.isPending}
                          onClick={() => void handleRejectReport(report)}
                        >
                          {t(
                            publishesListing
                              ? 'sellerAppraisals.declinePrice'
                              : 'sellerAppraisals.rejectReport',
                          )}
                        </Button>
                      </div>
                    )}

                    {report.status === 'SUBMITTED' && rejectionCount >= 3 && (
                      <p className="appraisal-notice">
                        {t('sellerAppraisals.revisionLimitReached')}
                      </p>
                    )}
                  </article>
                )
              })
            )}
          </section>

          {review.data ? (
            <p className="rounded-xl border border-border bg-card p-5 text-sm font-medium">
              {t('sellerAppraisals.reviewExists')} · {review.data.rating}/5 ★
            </p>
          ) : (
            canReview && (
              <form onSubmit={submitReview} className="space-y-6 rounded-xl border border-border bg-card p-5">
                {/* Header */}
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold text-foreground">
                    {t('sellerAppraisals.reviewTitle')}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Chia sẻ trải nghiệm thực tế của bạn với thẩm định viên này
                  </p>
                </div>

                {/* Error Message */}
                {error && (
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/50 bg-destructive/5 p-3 text-sm text-destructive"
                  >
                    {error}
                  </div>
                )}

                {/* Overall Rating - Prominent */}
                <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-4">
                  <label className="block text-sm font-semibold text-foreground">
                    {t('sellerAppraisals.rating')}
                  </label>
                  <StarRating name="rating" defaultValue={5} required />
                </div>

                {/* Rating Criteria Section */}
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-foreground">
                    Đánh giá chi tiết theo tiêu chí
                  </h3>
                  <div className="grid gap-5 sm:grid-cols-2">
                    {[
                      ['accuracy', 'accuracy'],
                      ['professionalism', 'professionalism'],
                      ['communication', 'communication'],
                      ['timeliness', 'timeliness'],
                    ].map(([name, label]) => (
                      <div key={name} className="space-y-2">
                        <label className="block text-sm font-medium text-foreground">
                          {t(`sellerAppraisals.${label}`)}
                        </label>
                        <StarRating name={name} defaultValue={5} />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Recommendation Section */}
                <div className="space-y-3 border-t border-border pt-4">
                  <label className="block text-sm font-semibold text-foreground">
                    {t('sellerAppraisals.recommend')}
                  </label>
                  <RecommendationChoice />
                </div>

                {/* Comment Section */}
                <div className="space-y-2">
                  <label htmlFor="review-comment" className="block text-sm font-medium text-foreground">
                    {t('sellerAppraisals.comment')}
                  </label>
                  <textarea
                    id="review-comment"
                    name="comment"
                    maxLength="2000"
                    rows="4"
                    placeholder="Mô tả chi tiết về trải nghiệm thẩm định, độ chính xác, chuyên nghiệp, và dịch vụ của thẩm định viên..."
                    className="w-full rounded-lg border border-input bg-background p-3 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  <p className="text-xs text-muted-foreground">
                    Tối đa 2000 ký tự
                  </p>
                </div>

                {/* Submit Button */}
                <div className="flex justify-end gap-2 border-t border-border pt-4">
                  <Button
                    type="submit"
                    disabled={createReview.isPending}
                    className="min-h-10"
                  >
                    {createReview.isPending
                      ? t('sellerAppraisals.submitting')
                      : t('sellerAppraisals.submitReview')}
                  </Button>
                </div>
              </form>
            )
          )}
        </div>

        <aside className="space-y-4">
          <AppraiserProfileCard
            profileId={assignmentData.appraiserProfileId}
            name={assignmentData.appraiserName}
            avatarUrl={assignmentData.appraiserAvatarUrl}
            rating={assignmentData.appraiserRating}
            reviewCount={assignmentData.appraiserReviewCount}
            completedCount={assignmentData.appraiserCompletedCount}
            specialties={assignmentData.appraiserSpecialties}
          />

          <section className="space-y-3 rounded-xl border border-border bg-card p-4">
            <h2 className="text-xs font-semibold text-muted-foreground">
              {t('sellerAppraisals.feeAndSlaTitle')}
            </h2>
            <dl className="grid gap-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <dt className="shrink-0 text-muted-foreground">
                  {t('sellerAppraisals.agreedFee')}
                </dt>
                <dd className="text-right font-semibold text-foreground tabular-nums">
                  {assignmentData.sourceType === 'DIRECT_CLAIM' ||
                  Number(assignmentData.agreedFee) === 0
                    ? t('sellerAppraisals.directFreeFee')
                    : formatVnd(assignmentData.agreedFee, i18n.language)}
                </dd>
              </div>
              {deadline && (
                <div className="flex items-center justify-between gap-2">
                  <dt className="shrink-0 text-muted-foreground">
                    {t('appraiser.assignmentDetail.deadlineLabel')}
                  </dt>
                  <dd className="text-right font-medium text-foreground">
                    {formatLocalDate(deadline, i18n.language)}
                  </dd>
                </div>
              )}
            </dl>
            {assignmentData.conversationId && (
              <Button asChild variant="outline" className="w-full">
                <Link to={`/chat/${encodeURIComponent(assignmentData.conversationId)}`}>
                  <MessageCircle aria-hidden="true" className="size-4" />
                  <span>{t('sellerAppraisals.messageAppraiser')}</span>
                </Link>
              </Button>
            )}
          </section>

          {request.data?.listing && (
            <AppraisalListingPreview
              listing={request.data.listing}
              expectedPrice={shopExpectedPrice}
              compact
            />
          )}

          {reportList.length > 0 && (
            <section className="space-y-3 rounded-xl border border-border bg-card p-4">
              <h2 className="text-xs font-semibold text-muted-foreground">
                {t('sellerAppraisals.timelineTitle')}
              </h2>
              <ol className="space-y-2.5 text-xs">
                {reportList.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 border-b border-border pb-2 last:border-b-0 last:pb-0"
                  >
                    <div className="space-y-0.5">
                      <p className="font-medium text-foreground">
                        {t('appraiser.assignmentDetail.revision', {
                          number: item.revisionNumber,
                        })}
                      </p>
                      <p className="text-muted-foreground">
                        {formatLocalDate(item.submittedAt, i18n.language)}
                      </p>
                    </div>
                    <AppraiserStatusBadge domain="report" status={item.status} size="sm" />
                  </li>
                ))}
              </ol>
            </section>
          )}
        </aside>
      </div>
    </section>
  )
}
