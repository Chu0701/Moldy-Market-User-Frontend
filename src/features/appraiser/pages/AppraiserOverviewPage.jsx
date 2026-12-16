import {
  ArrowRight,
  BriefcaseBusiness,
  ClipboardCheck,
  ClipboardList,
  UserRound,
  WalletCards,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { ErrorState } from '@/components/feedback/ErrorState'
import { Button } from '@/components/ui/button'
import { AppraiserPageShell } from '@/features/appraiser/components/AppraiserPageShell'
import { AppraiserStatusBadge } from '@/features/appraiser/components/AppraiserStatusBadge'
import {
  useMyAppraisalAssignments,
  useMyAppraisalInvitations,
  useMyAppraiserProfile,
  useOpenAppraisalRequests,
} from '@/features/appraiser/hooks/useAppraiserData'
import {
  formatShortCode,
  resolveEffectiveStatus,
} from '@/features/appraiser/utils/appraisalLifecycle'
import { formatVnd } from '@/features/appraiser/utils/formatters'
import { useSession } from '@/features/auth/hooks/useSession'

const destinations = [
  { to: '/appraiser/requests', label: 'appraiser.overview.requests', icon: ClipboardList },
  {
    to: '/appraiser/opportunities',
    label: 'appraiser.overview.opportunities',
    icon: BriefcaseBusiness,
  },
  { to: '/appraiser/assignments', label: 'appraiser.overview.assignments', icon: WalletCards },
  { to: '/appraiser/profile', label: 'appraiser.overview.profile', icon: UserRound },
]

export function AppraiserOverviewPage() {
  const { t, i18n } = useTranslation()
  const { profileQuery: sessionQuery } = useSession()
  const userId = sessionQuery.data?.id

  const profileQuery = useMyAppraiserProfile(userId)
  const assignmentsQuery = useMyAppraisalAssignments(userId, 1)
  const openRequestsQuery = useOpenAppraisalRequests(userId, 1, Boolean(userId))
  const invitationsQuery = useMyAppraisalInvitations(userId, 1)

  const rawAssignments = assignmentsQuery.data?.items ?? []
  const enrichedAssignments = rawAssignments.map((assignment) => ({
    assignment,
    effectiveStatus: resolveEffectiveStatus({
      assignmentStatus: assignment.status,
      latestReportStatus: assignment.latestReportStatus,
    }),
  }))

  const activeAssignments = enrichedAssignments.filter(({ effectiveStatus }) =>
    ['ASSIGNED', 'IN_PROGRESS', 'REVISION_REQUESTED'].includes(effectiveStatus),
  )
  const completedFromList = enrichedAssignments.filter(
    ({ effectiveStatus }) => effectiveStatus === 'COMPLETED',
  ).length
  const completedCount = Math.max(
    profileQuery.data?.totalCompletedAppraisals ?? 0,
    completedFromList,
  )
  const openRequestsCount =
    openRequestsQuery.data?.totalElements ?? openRequestsQuery.data?.items?.length ?? 0
  const pendingInvitationsCount = (invitationsQuery.data?.items ?? []).filter(
    (invitation) => invitation.status === 'PENDING',
  ).length

  const isLoadingStats = profileQuery.isPending || assignmentsQuery.isPending
  const allCoreFailed =
    assignmentsQuery.isError && openRequestsQuery.isError && invitationsQuery.isError

  const statCards = [
    {
      label: t('appraiser.overview.statsActive'),
      value: activeAssignments.length,
      to: '/appraiser/assignments',
      highlight: activeAssignments.length > 0,
    },
    {
      label: t('appraiser.overview.statsCompleted'),
      value: completedCount,
      to: '/appraiser/assignments',
    },
    {
      label: t('appraiser.overview.statsOpenRequests'),
      value: openRequestsCount,
      to: '/appraiser/requests',
    },
    {
      label: t('appraiser.overview.statsPendingInvitations'),
      value: pendingInvitationsCount,
      to: '/appraiser/opportunities?tab=invitations',
      highlight: pendingInvitationsCount > 0,
    },
  ]

  return (
    <AppraiserPageShell
      title={t('appraiser.overview.title')}
      description={t('appraiser.overview.description')}
    >
      <div className="space-y-6">
        <section className="rounded-2xl border border-border bg-card p-6 sm:p-8">
          <p className="text-xs font-medium text-muted-foreground">
            {t('appraiser.overview.eyebrow')}
          </p>
          <h2 className="mt-2 max-w-2xl text-2xl leading-tight font-semibold sm:text-3xl">
            {t('appraiser.overview.welcome')}
          </h2>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            {t('appraiser.overview.intro')}
          </p>
        </section>

        {isLoadingStats ? (
          <div
            role="status"
            aria-label={t('appraiser.overview.loading')}
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
          >
            <span className="sr-only">{t('appraiser.overview.loading')}</span>
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="skeleton-shimmer h-24 rounded-xl border border-border" />
            ))}
          </div>
        ) : allCoreFailed ? (
          <ErrorState
            title={t('appraiser.overview.errorTitle')}
            description={t('appraiser.overview.errorDescription')}
            onRetry={() => {
              void assignmentsQuery.refetch()
              void openRequestsQuery.refetch()
              void invitationsQuery.refetch()
            }}
            isRetrying={
              assignmentsQuery.isFetching ||
              openRequestsQuery.isFetching ||
              invitationsQuery.isFetching
            }
          />
        ) : (
          <>
            <section aria-label={t('appraiser.overview.title')}>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {statCards.map((card) => (
                  <Link
                    key={card.label}
                    to={card.to}
                    className="rounded-xl border border-border bg-card p-4 transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <p className="text-xs font-medium text-muted-foreground">{card.label}</p>
                    <p
                      className={`mt-2 text-2xl font-semibold tabular-nums ${card.highlight ? 'text-warning' : 'text-foreground'}`}
                    >
                      {card.value}
                    </p>
                  </Link>
                ))}
              </div>
            </section>

            {activeAssignments.length > 0 && (
              <section aria-labelledby="appraiser-active-work-title" className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="appraiser-active-work-title" className="text-lg font-semibold">
                    {t('appraiser.overview.activeSectionTitle')}
                  </h2>
                  <Link
                    to="/appraiser/assignments"
                    className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                  >
                    {t('appraiser.overview.viewAllAssignments')}
                  </Link>
                </div>

                <div className="grid gap-3">
                  {activeAssignments.slice(0, 3).map(({ assignment, effectiveStatus }) => {
                    const isDirect = assignment.sourceType === 'DIRECT_CLAIM'
                    const title =
                      assignment.listingTitle ||
                      (isDirect
                        ? t('sellerAppraisals.assignment')
                        : t('appraiser.assignments.requestReference', {
                            id: formatShortCode(assignment.appraisalRequestId),
                          }))

                    return (
                      <article key={assignment.id} className="appraisal-urgent-row">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <AppraiserStatusBadge domain="lifecycle" status={effectiveStatus} />
                            <span className="font-mono text-xs text-muted-foreground">
                              {formatShortCode(assignment.id)}
                            </span>
                          </div>
                          <h3 className="line-clamp-1 text-sm font-semibold text-foreground sm:text-base">
                            {title}
                          </h3>
                          {assignment.expectedPrice != null && (
                            <p className="text-xs text-muted-foreground tabular-nums">
                              {t('appraiser.listingFields.sellerExpectedPrice')}:{' '}
                              <span className="font-medium text-foreground">
                                {formatVnd(assignment.expectedPrice, i18n.language)}
                              </span>
                            </p>
                          )}
                        </div>
                        <Button asChild size="sm" className="shrink-0">
                          <Link to={`/appraiser/assignments/${assignment.id}`}>
                            <ClipboardCheck aria-hidden="true" className="size-4" />
                            <span>{t('appraiser.overview.openWorkAction')}</span>
                          </Link>
                        </Button>
                      </article>
                    )
                  })}
                </div>
              </section>
            )}
          </>
        )}

        <section aria-labelledby="appraiser-shortcuts-title" className="space-y-3">
          <h2 id="appraiser-shortcuts-title" className="text-lg font-semibold">
            {t('appraiser.overview.shortcutsTitle')}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {destinations.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="group flex min-h-20 items-center gap-4 rounded-xl border border-border bg-card p-4 transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <span className="min-w-0 flex-1 text-sm font-semibold">{t(label)}</span>
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </AppraiserPageShell>
  )
}
