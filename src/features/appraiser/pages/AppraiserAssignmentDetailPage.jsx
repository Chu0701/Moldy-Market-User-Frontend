import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Eye,
  MessageCircle,
  Save,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useBlocker, useParams } from 'react-router'

import { useConfirm } from '@/components/confirmation/confirmContext'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { ForbiddenState } from '@/components/feedback/ForbiddenState'
import { useToast } from '@/components/feedback/toastContext'
import { Button } from '@/components/ui/button'
import { AppraisalActionMenu } from '@/features/appraiser/components/AppraisalActionMenu'
import { AppraisalLifecycleStepper } from '@/features/appraiser/components/AppraisalLifecycleStepper'
import { AppraisalListingPreview } from '@/features/appraiser/components/AppraisalListingPreview'
import { AppraiserPageShell } from '@/features/appraiser/components/AppraiserPageShell'
import { AppraiserStatusBadge } from '@/features/appraiser/components/AppraiserStatusBadge'
import { EvidenceDropzone } from '@/features/appraiser/components/EvidenceDropzone'
import { EvidenceGallery } from '@/features/appraiser/components/EvidenceGallery'
import { ChecklistItemCompact } from '@/features/appraiser/components/ChecklistItemCompact'
import { StructuredAssessmentView } from '@/features/appraiser/components/StructuredAssessmentView'
import {
  useAppraisalAssignment,
  useAppraisalReportHistory,
  useAppraisalRequest,
  useCancelAppraisalAssignment,
  useStartAppraisalAssignment,
  useSubmitAppraisalReport,
} from '@/features/appraiser/hooks/useAppraiserData'
import { useCurrentTime } from '@/features/appraiser/hooks/useCurrentTime'
import { appraisalReportSchema } from '@/features/appraiser/schemas/appraiserSchemas'
import {
  computePriceDelta,
  formatCountdown,
  formatShortCode,
  formatVndInput,
  parseVndInput,
  resolveEffectiveStatus,
} from '@/features/appraiser/utils/appraisalLifecycle'
import {
  appendEvidenceCaptions,
  CHECKLIST_GROUPS,
  createDefaultChecklist,
  extractEvidenceCaptions,
  OUTCOME_OPTIONS,
  RATIONALE_TAGS,
  serializeStructuredAssessment,
} from '@/features/appraiser/utils/conditionChecklist'
import { formatLocalDate, formatVnd } from '@/features/appraiser/utils/formatters'
import { canSubmitAppraisalReport } from '@/features/appraiser/utils/reportEligibility'
import { useSession } from '@/features/auth/hooks/useSession'
import { cn } from '@/lib/utils'
import { uploadMediaFile } from '@/services/files/fileUploadService'

const MOBILE_STEPS = ['product', 'condition', 'defect', 'functional', 'valuation', 'conclusion']
const DETAIL_FIELDS = [
  'physicalCondition',
  'scratchesDamage',
  'wearLevel',
  'missingComponents',
  'availableAccessories',
  'missingAccessories',
  'accessoryNotes',
  'valuationRemarks',
  'recommendations',
  'additionalRemarks',
]
const DETAIL_FIELD_GROUPS = [
  { key: 'physical', fields: DETAIL_FIELDS.slice(0, 4) },
  { key: 'accessories', fields: DETAIL_FIELDS.slice(4, 7) },
  { key: 'valuation', fields: DETAIL_FIELDS.slice(7, 8) },
  { key: 'final', fields: DETAIL_FIELDS.slice(8) },
]

/**
 * DEPRECATED: Use ChecklistItemCompact instead.
 * This component has been replaced by ChecklistItemCompact.
 */

function readDraft(assignmentId) {
  if (!assignmentId || typeof sessionStorage === 'undefined') return null
  try {
    const raw = sessionStorage.getItem(`appraisal-report-draft:${assignmentId}`)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeDraft(assignmentId, draft) {
  if (!assignmentId || typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.setItem(`appraisal-report-draft:${assignmentId}`, JSON.stringify(draft))
  } catch {
    // Ignore storage quota errors cleanly.
  }
}

function clearDraft(assignmentId) {
  if (!assignmentId || typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.removeItem(`appraisal-report-draft:${assignmentId}`)
  } catch {
    // Ignore storage removal errors cleanly.
  }
}

export function AppraiserAssignmentDetailPage() {
  const { t, i18n } = useTranslation()
  const { assignmentId } = useParams()
  const { confirm } = useConfirm()
  const { pushToast } = useToast()
  const now = useCurrentTime()

  const { profileQuery: sessionQuery } = useSession()
  const userId = sessionQuery.data?.id
  const assignmentQuery = useAppraisalAssignment(userId, assignmentId)
  const requestQuery = useAppraisalRequest(userId, assignmentQuery.data?.appraisalRequestId)
  const historyQuery = useAppraisalReportHistory(userId, assignmentId, assignmentQuery.isSuccess)
  const startMutation = useStartAppraisalAssignment(userId, assignmentId)
  const cancelMutation = useCancelAppraisalAssignment(userId, assignmentId)
  const submitMutation = useSubmitAppraisalReport(userId, assignmentId)

  const initialDraft = useMemo(() => readDraft(assignmentId), [assignmentId])
  const [mobileStep, setMobileStep] = useState('product')
  const [outcome, setOutcome] = useState(() => initialDraft?.outcome || 'PROPOSE_PRICE')
  const [assessedDisplay, setAssessedDisplay] = useState(() => initialDraft?.assessedDisplay || '')
  const [checklist, setChecklist] = useState(
    () => initialDraft?.checklist || createDefaultChecklist(),
  )
  const [rationales, setRationales] = useState(() =>
    Array.isArray(initialDraft?.rationales) ? initialDraft.rationales : [],
  )
  const [extraNotes, setExtraNotes] = useState(() => initialDraft?.extraNotes || '')
  const [details, setDetails] = useState(() => initialDraft?.details || {})
  const [outlierConfirmed, setOutlierConfirmed] = useState(false)
  const [outlierError, setOutlierError] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [draftSavedAt, setDraftSavedAt] = useState('')

  const [evidenceItems, setEvidenceItems] = useState([])
  const [confirmedFiles, setConfirmedFiles] = useState({})
  const [isUploadingEvidence, setIsUploadingEvidence] = useState(false)
  const [actionError, setActionError] = useState('')
  const [evidenceError, setEvidenceError] = useState('')

  const serializedCondition = useMemo(
    () =>
      serializeStructuredAssessment({
        outcome,
        checklist,
        rationales,
        extraNotes,
      }),
    [outcome, checklist, rationales, extraNotes],
  )

  const { control, register, handleSubmit, reset, setValue, formState } = useForm({
    resolver: zodResolver(appraisalReportSchema),
    mode: 'onTouched',
    defaultValues: {
      description: initialDraft?.description || '',
      conditionAssessment: serializedCondition,
      assessedValue: initialDraft?.assessedDisplay || '',
      imageUrls: '',
      documentUrls: '',
    },
  })

  const descriptionValue = useWatch({ control, name: 'description' }) || ''
  const parsedAssessedValue = parseVndInput(assessedDisplay)

  useEffect(() => {
    setValue('conditionAssessment', serializedCondition, { shouldValidate: true })
  }, [serializedCondition, setValue])

  useEffect(() => {
    setValue('assessedValue', assessedDisplay, { shouldValidate: Boolean(assessedDisplay) })
  }, [assessedDisplay, setValue])

  useEffect(() => {
    if (submitMutation.isSuccess) return undefined
    const timer = setTimeout(() => {
      if (
        !descriptionValue &&
        !assessedDisplay &&
        !extraNotes &&
        !Object.values(details).some(Boolean)
      )
        return
      writeDraft(assignmentId, {
        outcome,
        assessedDisplay,
        description: descriptionValue,
        checklist,
        rationales,
        extraNotes,
        details,
      })
      setDraftSavedAt(
        new Intl.DateTimeFormat(i18n.resolvedLanguage || 'vi', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }).format(new Date()),
      )
    }, 400)
    return () => clearTimeout(timer)
  }, [
    assignmentId,
    outcome,
    assessedDisplay,
    descriptionValue,
    checklist,
    rationales,
    extraNotes,
    details,
    submitMutation.isSuccess,
    i18n.resolvedLanguage,
  ])

  const hasUnsavedWork = Boolean(
    (formState.isDirty ||
      assessedDisplay ||
      descriptionValue ||
      extraNotes ||
      Object.values(details).some(Boolean) ||
      evidenceItems.length) &&
    !submitMutation.isSuccess,
  )
  const blocker = useBlocker(hasUnsavedWork)

  useEffect(() => {
    if (!hasUnsavedWork) return undefined
    const warnBeforeUnload = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', warnBeforeUnload)
    return () => window.removeEventListener('beforeunload', warnBeforeUnload)
  }, [hasUnsavedWork])

  async function handleStartAssignment() {
    setActionError('')
    const accepted = await confirm({
      title: t('appraiser.assignmentDetail.startConfirmTitle'),
      description: t('appraiser.assignmentDetail.startConfirmDescription'),
      confirmText: t('appraiser.assignmentDetail.start'),
      severity: 'normal',
      onConfirm: () => startMutation.mutateAsync(),
      getErrorMessage: () => t('appraiser.errors.submitFailed'),
    })
    if (accepted) {
      pushToast(t('appraiser.messages.assignmentStarted'), 'success')
    }
  }

  async function handleCancelAssignment() {
    setActionError('')
    const accepted = await confirm({
      title: t('appraiser.assignmentDetail.cancelConfirmTitle'),
      description: t('appraiser.assignmentDetail.cancelConfirmDescription'),
      severity: 'danger',
      confirmText: t('appraiser.assignmentDetail.cancel'),
      requireReason: {
        label: t('appraiser.assignmentDetail.cancelReasonLabel'),
        minLength: 10,
        maxLength: 500,
      },
      onConfirm: () => cancelMutation.mutateAsync(),
      getErrorMessage: () => t('appraiser.errors.submitFailed'),
    })
    if (accepted) {
      clearDraft(assignmentId)
      pushToast(t('appraiser.messages.assignmentCancelled'), 'success')
    }
  }

  async function handleValidatedSubmit(values) {
    setActionError('')
    setEvidenceError('')
    setOutlierError(false)

    const shopExpectedPrice =
      requestQuery.data?.expectedPrice ?? assignmentQuery.data?.expectedPrice ?? null
    const delta = computePriceDelta(shopExpectedPrice, values.assessedValue)

    if (delta?.severity === 'extreme' && !outlierConfirmed) {
      setOutlierError(true)
      setMobileStep('valuation')
      return
    }

    if (evidenceItems.length > 10) {
      setEvidenceError('appraiser.validation.evidenceMax')
      return
    }

    const formattedProposed = formatVnd(values.assessedValue, i18n.language)
    const formattedShop =
      shopExpectedPrice != null ? formatVnd(shopExpectedPrice, i18n.language) : null
    const deltaText =
      delta && delta.direction !== 'same'
        ? `${delta.roundedPercent > 0 ? `+${delta.roundedPercent}%` : `${delta.roundedPercent}%`}`
        : '0%'

    const accepted = await confirm({
      title: t('appraiser.assignmentDetail.submitConfirmTitle'),
      description: formattedShop
        ? t('appraiser.assignmentDetail.submitConfirmComparison', {
            shopPrice: formattedShop,
            proposedPrice: formattedProposed,
            delta: deltaText,
          })
        : t('appraiser.assignmentDetail.submitConfirmSingle', {
            proposedPrice: formattedProposed,
          }),
      targetLabel: requestQuery.data?.listing?.title || assignmentQuery.data?.listingTitle,
      severity:
        delta?.severity === 'warning' || delta?.severity === 'extreme' ? 'warning' : 'normal',
      confirmText: t('appraiser.assignmentDetail.submitReport'),
      onConfirm: async () => {
        setIsUploadingEvidence(true)
        try {
          const uploadedIds = []
          const confirmedForSubmit = { ...confirmedFiles }
          const captions = []

          for (const item of evidenceItems) {
            let fileId = confirmedForSubmit[item.id]
            if (!fileId) {
              const result = await uploadMediaFile({
                file: item.file,
                purpose: 'APPRAISAL_EVIDENCE',
                allowVideo: false,
                resolveDownloadUrl: false,
              })
              fileId = result.fileId
              confirmedForSubmit[item.id] = fileId
              setConfirmedFiles({ ...confirmedForSubmit })
            }
            uploadedIds.push(fileId)
            captions.push(item.caption || '')
          }

          const detailLines = DETAIL_FIELDS.flatMap((key) =>
            details[key]?.trim()
              ? [`${t(`appraiser.checklist.detailLabels.${key}`)}: ${details[key].trim()}`]
              : [],
          )
          const reportDescription = [values.description.trim(), ...detailLines].join('\n\n')
          const finalDescription = appendEvidenceCaptions(reportDescription, captions)
          if (finalDescription.length > 5000) {
            throw Object.assign(new Error('Report description is too long'), {
              code: 'APPRAISAL_DESCRIPTION_TOO_LONG',
            })
          }
          const payload = {
            description: finalDescription,
            conditionAssessment: values.conditionAssessment,
            assessedValue: values.assessedValue,
            ...(delta?.severity === 'extreme' ? { confirmOutlierPrice: true } : {}),
            ...(uploadedIds.length > 0 ? { mediaFileIds: uploadedIds } : {}),
          }

          await submitMutation.mutateAsync(payload)
          clearDraft(assignmentId)
          setEvidenceItems([])
          setDetails({})
          setConfirmedFiles({})
          setShowPreview(false)
          reset({
            description: '',
            conditionAssessment: serializeStructuredAssessment({
              outcome: 'PROPOSE_PRICE',
              checklist: createDefaultChecklist(),
              rationales: [],
              extraNotes: '',
            }),
            assessedValue: '',
            imageUrls: '',
            documentUrls: '',
          })
        } catch (error) {
          void historyQuery.refetch()
          void assignmentQuery.refetch()
          if (error?.code?.startsWith('FILE_')) {
            setEvidenceError('appraiser.assignmentDetail.evidenceUploadFailed')
          }
          throw error
        } finally {
          setIsUploadingEvidence(false)
        }
      },
      getErrorMessage: (err) =>
        err?.code?.startsWith('FILE_')
          ? t('appraiser.assignmentDetail.evidenceUploadFailed')
          : t('appraiser.errors.submitFailed'),
    })

    if (accepted) {
      pushToast(t('appraiser.messages.reportSubmitted'), 'success')
    }
  }

  if (assignmentQuery.isPending) {
    return (
      <AppraiserPageShell
        title={t('appraiser.assignmentDetail.title')}
        description={t('appraiser.assignmentDetail.description')}
      >
        <div
          role="status"
          aria-label={t('appraiser.assignmentDetail.loading')}
          className="space-y-4"
        >
          <div className="skeleton-shimmer h-36 rounded-xl" />
          <div className="skeleton-shimmer h-48 rounded-xl" />
        </div>
      </AppraiserPageShell>
    )
  }

  if (assignmentQuery.isError) {
    return (
      <AppraiserPageShell
        title={t('appraiser.assignmentDetail.title')}
        description={t('appraiser.assignmentDetail.description')}
      >
        {assignmentQuery.error?.status === 403 ? (
          <ForbiddenState />
        ) : (
          <ErrorState
            title={t('appraiser.assignmentDetail.errorTitle')}
            description={t('appraiser.assignmentDetail.errorDescription')}
            onRetry={() => void assignmentQuery.refetch()}
            isRetrying={assignmentQuery.isFetching}
          />
        )}
      </AppraiserPageShell>
    )
  }

  const assignment = assignmentQuery.data
  const isDirect = assignment.sourceType === 'DIRECT_CLAIM'
  const listing = requestQuery.data?.listing
  const reports = historyQuery.data ?? []
  const shopExpectedPrice = requestQuery.data?.expectedPrice ?? assignment.expectedPrice ?? null
  const referencePrice = listing?.referencePrice ?? null
  const deadline = assignment.requestDeadline ?? requestQuery.data?.deadline ?? null
  const countdown = deadline ? formatCountdown(deadline, now, t) : ''
  const effectiveStatus = resolveEffectiveStatus({
    requestStatus: requestQuery.data?.status,
    assignmentStatus: assignment.status,
    latestReportStatus: reports[0]?.status ?? assignment.latestReportStatus,
  })
  const canCancel = ['ASSIGNED', 'IN_PROGRESS'].includes(assignment.status)
  const canStart = assignment.status === 'ASSIGNED'
  const canSubmitReport = canSubmitAppraisalReport(assignment.status, reports)

  const shopDelta = computePriceDelta(shopExpectedPrice, parsedAssessedValue)
  const refDelta = computePriceDelta(referencePrice, parsedAssessedValue)

  return (
    <AppraiserPageShell
      title={listing?.title || assignment.listingTitle || t('appraiser.assignmentDetail.title')}
      description={isDirect ? undefined : t('appraiser.assignmentDetail.description')}
      actions={
        <Button asChild variant="outline" size="sm">
          <Link to="/appraiser/assignments">{t('appraiser.assignmentDetail.backToList')}</Link>
        </Button>
      }
    >
      <div className="space-y-5">
        <AppraisalLifecycleStepper effectiveStatus={effectiveStatus} perspective="appraiser" />

        <section className="rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <AppraiserStatusBadge domain="lifecycle" status={effectiveStatus} />
                <span className="font-mono text-xs text-muted-foreground">
                  {formatShortCode(assignment.id)}
                </span>
                {!isDirect && (
                  <span className="text-xs text-muted-foreground">
                    {t('appraiser.assignmentDetail.requestShortRef', {
                      code: formatShortCode(assignment.appraisalRequestId),
                    })}
                  </span>
                )}
              </div>

              <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t('appraiser.assignmentDetail.agreedFee')}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground tabular-nums">
                    {isDirect || Number(assignment.agreedFee) === 0
                      ? t('appraiser.assignmentDetail.directFreeFee')
                      : formatVnd(assignment.agreedFee, i18n.language)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {t('appraiser.assignmentDetail.assignedAt')}
                  </dt>
                  <dd className="mt-1 text-sm text-foreground">
                    {formatLocalDate(assignment.assignedAt, i18n.language)}
                  </dd>
                </div>
                {assignment.startedAt && (
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {t('appraiser.assignmentDetail.startedAt')}
                    </dt>
                    <dd className="mt-1 text-sm text-foreground">
                      {formatLocalDate(assignment.startedAt, i18n.language)}
                    </dd>
                  </div>
                )}
                {deadline && (
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {t('appraiser.assignmentDetail.deadlineLabel')}
                    </dt>
                    <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <Clock3 aria-hidden="true" className="size-3.5 text-muted-foreground" />
                      <span>{countdown || formatLocalDate(deadline, i18n.language)}</span>
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {canStart && (
                <Button
                  type="button"
                  disabled={startMutation.isPending || cancelMutation.isPending}
                  onClick={() => void handleStartAssignment()}
                >
                  {t('appraiser.assignmentDetail.start')}
                </Button>
              )}
              {assignment.conversationId && (
                <Button asChild variant="outline">
                  <Link to={`/chat/${encodeURIComponent(assignment.conversationId)}`}>
                    <MessageCircle aria-hidden="true" className="size-4" />
                    <span>{t('appraiser.assignmentDetail.messageSeller')}</span>
                  </Link>
                </Button>
              )}
              {canCancel && (
                <AppraisalActionMenu
                  items={[
                    {
                      label: t('appraiser.assignmentDetail.cancel'),
                      destructive: true,
                      disabled: cancelMutation.isPending || startMutation.isPending,
                      onSelect: () => void handleCancelAssignment(),
                    },
                  ]}
                />
              )}
            </div>
          </div>
        </section>

        {listing && (
          <AppraisalListingPreview
            listing={listing}
            expectedPrice={shopExpectedPrice}
            showTitle={!isDirect}
          />
        )}
        {isDirect && requestQuery.isError && (
          <ErrorState
            title={t('appraiser.requestDetail.errorTitle')}
            description={t('appraiser.requestDetail.errorDescription')}
            onRetry={() => void requestQuery.refetch()}
            isRetrying={requestQuery.isFetching}
          />
        )}

        {actionError && (
          <p role="alert" className="appraisal-notice appraisal-notice-error">
            {t(actionError)}
          </p>
        )}

        {effectiveStatus === 'AWAITING_REVIEW' && (
          <p className="appraisal-notice appraisal-notice-warning">
            {t('appraiser.assignmentDetail.awaitingShop')}
          </p>
        )}

        {(!canSubmitReport || !historyQuery.isSuccess || reports.length > 0) && (
          <section className="space-y-4 rounded-xl border border-border bg-card p-5 sm:p-6">
            <div>
              <h2 className="text-lg font-semibold">
                {t('appraiser.assignmentDetail.reportHistoryTitle')}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {t('appraiser.assignmentDetail.reportHistoryDescription')}
              </p>
            </div>
            {historyQuery.isPending ? (
              <p role="status" className="text-sm text-muted-foreground">
                {t('appraiser.assignmentDetail.loadingHistory')}
              </p>
            ) : historyQuery.isError ? (
              historyQuery.error?.status === 403 ? (
                <ForbiddenState />
              ) : (
                <ErrorState
                  title={t('appraiser.assignmentDetail.historyErrorTitle')}
                  description={t('appraiser.assignmentDetail.historyErrorDescription')}
                  onRetry={() => void historyQuery.refetch()}
                  isRetrying={historyQuery.isFetching}
                />
              )
            ) : reports.length === 0 ? (
              <EmptyState
                title={t('appraiser.assignmentDetail.noReportsTitle')}
                description={t('appraiser.assignmentDetail.noReportsDescription')}
              />
            ) : (
              <div className="space-y-4">
                {reports.map((report) => {
                  const { cleanDescription, captions } = extractEvidenceCaptions(report.description)
                  return (
                    <article
                      key={report.id}
                      className="space-y-4 rounded-xl border border-border p-4"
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

                      <p className="text-lg font-semibold text-foreground tabular-nums">
                        {formatVnd(report.assessedValue, i18n.language)}
                      </p>

                      <div>
                        <h3 className="text-xs font-semibold text-muted-foreground">
                          {t('appraiser.assignmentDetail.summaryLabel')}
                        </h3>
                        <p className="mt-1 text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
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

                      <EvidenceGallery
                        media={report.media}
                        imageUrls={report.imageUrls}
                        documentUrls={report.documentUrls}
                        captions={captions}
                      />
                    </article>
                  )
                })}
              </div>
            )}
          </section>
        )}

        {canSubmitReport && historyQuery.isSuccess && (
          <form
            noValidate
            aria-busy={submitMutation.isPending || isUploadingEvidence}
            onSubmit={handleSubmit(handleValidatedSubmit)}
            className="space-y-6 rounded-xl border border-border bg-card p-5 sm:p-6"
          >
            <div className="space-y-4 border-b border-border pb-5">
              {/* Header Row: Title and Status Info */}
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-xl font-semibold tracking-tight text-foreground">
                      {t('appraiser.assignmentDetail.reportWorkspaceTitle')}
                    </h2>
                    <span className="text-xs font-mono text-muted-foreground">
                      #{formatShortCode(assignment.id)}
                    </span>
                  </div>
                  <p className="text-sm leading-5 text-foreground font-medium break-words">
                    {listing?.title ||
                      assignment.listingTitle ||
                      t('appraiser.assignmentDetail.submitReportHint')}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t('appraiser.assignmentDetail.assignmentCode', {
                      code: formatShortCode(assignment.id),
                    })}
                  </p>
                </div>

                {/* Status and Draft Save Badge */}
                <div className="flex shrink-0 flex-col gap-2 items-end sm:items-start">
                  {draftSavedAt && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs text-muted-foreground whitespace-nowrap">
                      <Save aria-hidden="true" className="size-3.5" />
                      {t('appraiser.assignmentDetail.draftSavedAt', { time: draftSavedAt })}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-medium">
                    <span
                      className={cn(
                        'inline-block size-2 rounded-full',
                        effectiveStatus === 'IN_PROGRESS' ? 'bg-info' : 'bg-muted-foreground',
                      )}
                      aria-hidden="true"
                    />
                    {t(`appraiser.assignmentDetail.status.${effectiveStatus}`)}
                  </span>
                </div>
              </div>

              {/* Quick Info Grid */}
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {shopExpectedPrice && (
                  <div className="rounded-lg border border-border/50 bg-muted/30 p-2.5">
                    <p className="text-xs text-muted-foreground">
                      {t('appraiser.assignmentDetail.vsShopPrice')}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-foreground tabular-nums">
                      {formatVnd(shopExpectedPrice, i18n.language)}
                    </p>
                  </div>
                )}
                {deadline && (
                  <div className="rounded-lg border border-border/50 bg-muted/30 p-2.5">
                    <p className="text-xs text-muted-foreground">
                      {t('appraiser.assignmentDetail.deadlineLabel')}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {countdown || formatLocalDate(deadline, i18n.language)}
                    </p>
                  </div>
                )}
                {assignment.agreedFee > 0 && (
                  <div className="rounded-lg border border-border/50 bg-muted/30 p-2.5">
                    <p className="text-xs text-muted-foreground">
                      {t('appraiser.assignmentDetail.agreedFee')}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-foreground tabular-nums">
                      {formatVnd(assignment.agreedFee, i18n.language)}
                    </p>
                  </div>
                )}
                {assignment.startedAt && (
                  <div className="rounded-lg border border-border/50 bg-muted/30 p-2.5">
                    <p className="text-xs text-muted-foreground">
                      {t('appraiser.assignmentDetail.startedAt')}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {formatLocalDate(assignment.startedAt, i18n.language)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div
              className="grid grid-cols-3 gap-2 md:grid-cols-6 overflow-x-auto"
              role="tablist"
              aria-label={t('appraiser.assignmentDetail.reportStepsLabel')}
            >
              {MOBILE_STEPS.map((stepKey, idx) => (
                <button
                  key={stepKey}
                  type="button"
                  role="tab"
                  aria-selected={mobileStep === stepKey}
                  onClick={() => setMobileStep(stepKey)}
                  className={cn(
                    'flex flex-col items-center justify-center min-h-14 rounded-lg border px-2.5 py-2 text-center text-xs font-medium transition-colors sm:px-3 md:px-4 flex-shrink-0',
                    mobileStep === stepKey
                      ? 'border-foreground bg-surface-subtle text-foreground ring-1 ring-foreground'
                      : 'border-border bg-card text-muted-foreground hover:text-foreground',
                  )}
                >
                  <span className="block text-[9px] uppercase tracking-wide opacity-70 mb-0.5">
                    {t('appraiser.assignmentDetail.stepLabel', { number: idx + 1 })}
                  </span>
                  <span className="block text-xs md:text-sm line-clamp-2">
                    {t(`appraiser.assignmentDetail.steps.${stepKey}`)}
                  </span>
                </button>
              ))}
            </div>

            {evidenceError && (
              <p role="alert" className="text-sm text-destructive">
                {t(evidenceError)}
              </p>
            )}

            {/* TAB 1: Product Information */}
            <div className={cn('space-y-5', mobileStep !== 'product' && 'hidden')}>
              <section className="space-y-4">
                <div>
                  <h3 className="text-base md:text-lg font-semibold text-foreground leading-snug">
                    {t('appraiser.assignmentDetail.steps.product')}
                  </h3>
                  <p className="mt-1 text-xs md:text-sm text-muted-foreground">
                    Thông tin sản phẩm và giá tham chiếu
                  </p>
                </div>

                {listing && (
                  <div className="space-y-4 rounded-lg border border-border/50 bg-muted/20 p-4">
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground">
                        Danh mục sản phẩm
                      </p>
                      <p className="mt-1 text-sm font-medium text-foreground">
                        {listing.categoryName || '—'}
                      </p>
                    </div>
                    {shopExpectedPrice && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground">
                          Giá dự kiến của người bán
                        </p>
                        <p className="mt-1 text-sm font-semibold text-foreground tabular-nums">
                          {formatVnd(shopExpectedPrice, i18n.language)}
                        </p>
                      </div>
                    )}
                    {referencePrice && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground">
                          Giá tham chiếu hệ thống
                        </p>
                        <p className="mt-1 text-sm font-semibold text-foreground tabular-nums">
                          {formatVnd(referencePrice, i18n.language)}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </section>
            </div>

            {/* TAB 2: Condition Assessment */}
            <div
              className={cn(
                'space-y-5',
                mobileStep !== 'condition' && 'hidden',
              )}
            >
              <section className="space-y-3">
                <div>
                  <h3 className="text-base md:text-lg font-semibold text-foreground leading-snug">
                    {t('appraiser.checklistGroups.physical')}
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t('appraiser.checklist.helper')}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {CHECKLIST_GROUPS[0].items.map((itemKey) => (
                    <ChecklistItemCompact
                      key={itemKey}
                      itemKey={itemKey}
                      current={checklist[itemKey] ?? { rating: 'GOOD', note: '' }}
                      onRatingChange={(rating) =>
                        setChecklist((prev) => ({
                          ...prev,
                          [itemKey]: { ...prev[itemKey], rating },
                        }))
                      }
                      onNoteChange={(note) =>
                        setChecklist((prev) => ({
                          ...prev,
                          [itemKey]: { ...prev[itemKey], note },
                        }))
                      }
                    />
                  ))}
                </div>
                {/* Detail fields for physical condition */}
                <div className="space-y-3 rounded-lg border border-border/50 bg-muted/20 p-3">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {t('appraiser.checklist.additionalAssessment')}
                  </p>
                  <div className="space-y-3">
                    {DETAIL_FIELD_GROUPS[0].fields.map((key) => (
                      <ChecklistItemCompact
                        key={key}
                        itemKey={key}
                        current={{ rating: 'GOOD', note: details[key] || '' }}
                        onRatingChange={() => {}}
                        onNoteChange={(note) => setDetails((prev) => ({ ...prev, [key]: note }))}
                        showNoteOnly
                      />
                    ))}
                  </div>
                </div>
              </section>

              {/* Section 2: Functional Testing */}
              <section className="space-y-3 border-t border-border pt-5">
                <h3 className="text-base md:text-lg font-semibold text-foreground leading-snug">
                  {t('appraiser.checklistGroups.functional')}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {CHECKLIST_GROUPS[1].items.map((itemKey) => (
                    <ChecklistItemCompact
                      key={itemKey}
                      itemKey={itemKey}
                      current={checklist[itemKey] ?? { rating: 'GOOD', note: '' }}
                      onRatingChange={(rating) =>
                        setChecklist((prev) => ({
                          ...prev,
                          [itemKey]: { ...prev[itemKey], rating },
                        }))
                      }
                      onNoteChange={(note) =>
                        setChecklist((prev) => ({
                          ...prev,
                          [itemKey]: { ...prev[itemKey], note },
                        }))
                      }
                    />
                  ))}
                </div>
              </section>

              {/* Section 3: Accessories */}
              <section className="space-y-3 border-t border-border pt-5">
                <h3 className="text-base md:text-lg font-semibold text-foreground leading-snug">
                  {t('appraiser.checklistGroups.accessories')}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {CHECKLIST_GROUPS[2].items.map((itemKey) => (
                    <ChecklistItemCompact
                      key={itemKey}
                      itemKey={itemKey}
                      current={checklist[itemKey] ?? { rating: 'GOOD', note: '' }}
                      onRatingChange={(rating) =>
                        setChecklist((prev) => ({
                          ...prev,
                          [itemKey]: { ...prev[itemKey], rating },
                        }))
                      }
                      onNoteChange={(note) =>
                        setChecklist((prev) => ({
                          ...prev,
                          [itemKey]: { ...prev[itemKey], note },
                        }))
                      }
                    />
                  ))}
                </div>
                {/* Accessory detail fields */}
                <div className="space-y-3 rounded-lg border border-border/50 bg-muted/20 p-3">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {t('appraiser.checklist.additionalAssessment')}
                  </p>
                  <div className="space-y-3">
                    {DETAIL_FIELD_GROUPS[1].fields.map((key) => (
                      <ChecklistItemCompact
                        key={key}
                        itemKey={key}
                        current={{ rating: 'GOOD', note: details[key] || '' }}
                        onRatingChange={() => {}}
                        onNoteChange={(note) => setDetails((prev) => ({ ...prev, [key]: note }))}
                        showNoteOnly
                      />
                    ))}
                  </div>
                </div>
              </section>

              {/* Section 4: Additional Checks */}
              <section className="space-y-3 border-t border-border pt-5">
                <h3 className="text-base md:text-lg font-semibold text-foreground leading-snug">
                  {t('appraiser.checklistGroups.additional')}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {CHECKLIST_GROUPS[3].items.map((itemKey) => (
                    <ChecklistItemCompact
                      key={itemKey}
                      itemKey={itemKey}
                      current={checklist[itemKey] ?? { rating: 'GOOD', note: '' }}
                      onRatingChange={(rating) =>
                        setChecklist((prev) => ({
                          ...prev,
                          [itemKey]: { ...prev[itemKey], rating },
                        }))
                      }
                      onNoteChange={(note) =>
                        setChecklist((prev) => ({
                          ...prev,
                          [itemKey]: { ...prev[itemKey], note },
                        }))
                      }
                    />
                  ))}
                </div>
              </section>
            </div>

            {/* TAB 3: Defect & Evidence */}
            <div
              className={cn(
                'space-y-5',
                mobileStep !== 'defect' && 'hidden',
              )}
            >
              <section className="space-y-4">
                <div>
                  <h3 className="text-base md:text-lg font-semibold text-foreground leading-snug">
                    {t('appraiser.assignmentDetail.steps.defect')}
                  </h3>
                  <p className="mt-1 text-xs md:text-sm text-muted-foreground">
                    Ghi nhận lỗi và tải lên hình ảnh minh chứng
                  </p>
                </div>

                {/* Defect Description */}
                <div className="space-y-1.5">
                  <label className="block text-sm font-medium" htmlFor="defect-description">
                    {t('appraiser.assignmentDetail.summaryLabel')}
                  </label>
                  <textarea
                    id="defect-description"
                    rows={4}
                    maxLength={5000}
                    placeholder={t('appraiser.assignmentDetail.summaryPlaceholder')}
                    aria-invalid={Boolean(formState.errors.description)}
                    className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register('description')}
                  />
                  {formState.errors.description && (
                    <span role="alert" className="text-xs font-normal text-destructive">
                      {t(formState.errors.description.message)}
                    </span>
                  )}
                </div>

                {/* Evidence Dropzone */}
                <EvidenceDropzone
                  items={evidenceItems}
                  onChange={(next) => {
                    setEvidenceItems(next)
                    setEvidenceError('')
                  }}
                  disabled={submitMutation.isPending || isUploadingEvidence}
                />

                {/* Evidence Gallery */}
                {evidenceItems.length > 0 && (
                  <div className="rounded-lg border border-border/50 bg-muted/20 p-4">
                    <h4 className="text-sm font-semibold text-foreground mb-3">
                      Hình ảnh đã chọn ({evidenceItems.length})
                    </h4>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {evidenceItems.map((item) => (
                        <div key={item.id} className="rounded-lg border border-border p-2 text-xs">
                          <p className="font-medium text-foreground truncate">{item.file.name}</p>
                          {item.caption && (
                            <p className="mt-1 text-muted-foreground truncate">{item.caption}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* TAB 4: Functional Testing */}
            <div
              className={cn(
                'space-y-5',
                mobileStep !== 'functional' && 'hidden',
              )}
            >
              <section className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    {t('appraiser.assignmentDetail.steps.functional')}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Ghi chú bổ sung về kiểm tra chức năng
                  </p>
                </div>

                {/* Extra Notes */}
                <div className="space-y-3">
                  <label className="grid gap-1.5 text-sm font-medium">
                    <span>{t('appraiser.checklist.extraNotesLabel')}</span>
                    <textarea
                      rows={4}
                      maxLength={1000}
                      value={extraNotes}
                      onChange={(event) => setExtraNotes(event.target.value)}
                      placeholder={t('appraiser.checklist.extraNotesPlaceholder')}
                      className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </label>
                </div>
              </section>
            </div>

            {/* TAB 5: Market Valuation */}
            <div
              className={cn(
                'space-y-5',
                mobileStep !== 'valuation' && 'hidden',
              )}
            >
              <section className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    {t('appraiser.assignmentDetail.steps.valuation')}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Xác định kết luận định giá và giá thẩm định
                  </p>
                </div>

                {/* Outcome Selector */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-foreground">
                    {t('appraiser.assignmentDetail.outcomeLabel')}
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {OUTCOME_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        aria-pressed={outcome === opt}
                        onClick={() => {
                          setOutcome(opt)
                          if (opt === 'AGREE_PRICE' && shopExpectedPrice > 0) {
                            setAssessedDisplay(formatVndInput(String(Math.round(shopExpectedPrice))))
                            setOutlierConfirmed(false)
                            setOutlierError(false)
                          }
                        }}
                        className={cn(
                          'flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-colors',
                          outcome === opt
                            ? 'border-foreground bg-surface-subtle ring-1 ring-foreground'
                            : 'border-border bg-card hover:bg-surface-subtle',
                        )}
                      >
                        <span className="text-sm font-semibold text-foreground">
                          {t(`appraiser.assignmentDetail.outcomes.${opt}`)}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {t(`appraiser.assignmentDetail.outcomesDesc.${opt}`)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Assessed Value */}
                <div className="space-y-2">
                  <label className="grid max-w-md gap-1.5 text-sm font-medium" htmlFor="report-value">
                    <span>{t('appraiser.assignmentDetail.assessedValue')}</span>
                    <div className="relative flex items-center">
                      <input
                        id="report-value"
                        type="text"
                        inputMode="numeric"
                        value={assessedDisplay}
                        onChange={(event) => {
                          setAssessedDisplay(formatVndInput(event.target.value))
                          setOutlierConfirmed(false)
                          setOutlierError(false)
                        }}
                        placeholder="13.444.444"
                        aria-invalid={Boolean(formState.errors.assessedValue)}
                        className="min-h-11 w-full rounded-lg border border-input bg-background pr-10 pl-3 font-semibold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      <span className="pointer-events-none absolute right-3 text-xs font-medium text-muted-foreground">
                        đ
                      </span>
                    </div>
                  </label>

                  {formState.errors.assessedValue && (
                    <p role="alert" className="text-xs text-destructive">
                      {t(formState.errors.assessedValue.message)}
                    </p>
                  )}

                  {/* Price Deltas */}
                  {parsedAssessedValue > 0 && (shopDelta || refDelta) && (
                    <div className="flex flex-wrap gap-3 text-xs">
                      {shopDelta && (
                        <span className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 tabular-nums">
                          {t('appraiser.assignmentDetail.vsShopPrice')}:{' '}
                          <strong
                            className={cn(
                              shopDelta.severity === 'extreme'
                                ? 'text-destructive'
                                : shopDelta.severity === 'warning'
                                  ? 'text-warning'
                                  : 'text-foreground',
                            )}
                          >
                            {shopDelta.roundedPercent > 0
                              ? `+${shopDelta.roundedPercent}%`
                              : `${shopDelta.roundedPercent}%`}
                          </strong>
                        </span>
                      )}
                      {refDelta && (
                        <span className="rounded-lg border border-border bg-surface-subtle px-2.5 py-1.5 tabular-nums">
                          {t('appraiser.assignmentDetail.vsReferencePrice')}:{' '}
                          <strong>
                            {refDelta.roundedPercent > 0
                              ? `+${refDelta.roundedPercent}%`
                              : `${refDelta.roundedPercent}%`}
                          </strong>
                        </span>
                      )}
                    </div>
                  )}

                  {/* Outlier Warning */}
                  {shopDelta &&
                    (shopDelta.severity === 'warning' || shopDelta.severity === 'extreme') && (
                      <div
                        role="alert"
                        className={cn(
                          'appraisal-notice space-y-2',
                          shopDelta.severity === 'extreme'
                            ? 'appraisal-notice-error'
                            : 'appraisal-notice-warning',
                        )}
                      >
                        <div className="flex items-start gap-2">
                          <AlertTriangle
                            aria-hidden="true"
                            className="mt-0.5 size-4 shrink-0 text-warning"
                          />
                          <p className="text-xs leading-5">
                            {t('appraiser.assignmentDetail.outlierWarning', {
                              percent:
                                shopDelta.roundedPercent > 0
                                  ? `+${shopDelta.roundedPercent}%`
                                  : `${shopDelta.roundedPercent}%`,
                              shopPrice: formatVnd(shopExpectedPrice, i18n.language),
                              proposedPrice: formatVnd(parsedAssessedValue, i18n.language),
                            })}
                          </p>
                        </div>
                        {shopDelta.severity === 'extreme' && (
                          <label className="flex cursor-pointer items-start gap-2 text-xs font-medium text-foreground">
                            <input
                              type="checkbox"
                              checked={outlierConfirmed}
                              onChange={(event) => {
                                setOutlierConfirmed(event.target.checked)
                                setOutlierError(false)
                              }}
                              className="mt-0.5 size-4 rounded border-input"
                            />
                            <span>{t('appraiser.assignmentDetail.outlierConfirmCheckbox')}</span>
                          </label>
                        )}
                        {outlierError && (
                          <p className="text-xs font-semibold text-destructive">
                            {t('appraiser.assignmentDetail.outlierConfirmRequired')}
                          </p>
                        )}
                      </div>
                    )}
                </div>

                {/* Valuation Basis Detail Fields */}
                <div className="space-y-3 border-t border-border pt-4">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {t('appraiser.checklist.additionalAssessment')}
                  </p>
                  <div className="space-y-3">
                    {DETAIL_FIELD_GROUPS[2].fields.map((key) => (
                      <ChecklistItemCompact
                        key={key}
                        itemKey={key}
                        current={{ rating: 'GOOD', note: details[key] || '' }}
                        onRatingChange={() => {}}
                        onNoteChange={(note) => setDetails((prev) => ({ ...prev, [key]: note }))}
                        showNoteOnly
                      />
                    ))}
                  </div>
                </div>
              </section>
            </div>

            {/* TAB 6: Appraiser Conclusion */}
            <div
              className={cn(
                'space-y-5',
                mobileStep !== 'conclusion' && 'hidden',
              )}
            >
              <section className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-foreground">
                    {t('appraiser.assignmentDetail.steps.conclusion')}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Tóm tắt và các yếu tố định giá
                  </p>
                </div>

                {/* Rationales Selector */}
                <div className="space-y-3 rounded-lg border border-border/50 bg-muted/20 p-4">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">
                      {t('appraiser.checklist.rationalesTitle')}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Chọn các yếu tố ảnh hưởng đến định giá của bạn
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {RATIONALE_TAGS.map((tag) => {
                      const selected = rationales.includes(tag)
                      return (
                        <button
                          key={tag}
                          type="button"
                          aria-pressed={selected}
                          onClick={() =>
                            setRationales((prev) =>
                              prev.includes(tag)
                                ? prev.filter((item) => item !== tag)
                                : [...prev, tag],
                            )
                          }
                          className={cn(
                            'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors',
                            selected
                              ? 'border-foreground bg-foreground text-background'
                              : 'border-border bg-surface-subtle text-muted-foreground hover:text-foreground',
                          )}
                        >
                          {t(`appraiser.checklist.rationales.${tag}`)}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Summary/Conclusion */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-sm font-medium" htmlFor="summary-text">
                      {t('appraiser.assignmentDetail.summaryLabel')}
                    </label>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      {descriptionValue.length}/5.000
                    </span>
                  </div>
                  <textarea
                    id="summary-text"
                    rows={4}
                    maxLength={5000}
                    placeholder={t('appraiser.assignmentDetail.summaryPlaceholder')}
                    aria-invalid={Boolean(formState.errors.description)}
                    className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 font-normal outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    {...register('description')}
                  />
                  {formState.errors.description && (
                    <span role="alert" className="text-xs font-normal text-destructive">
                      {t(formState.errors.description.message)}
                    </span>
                  )}
                </div>
              </section>
            </div>

            {showPreview && (
              <section
                aria-label={t('appraiser.assignmentDetail.previewTitleReport')}
                className="space-y-4 rounded-xl border border-info/30 bg-surface-subtle p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
                    <CheckCircle2 aria-hidden="true" className="size-4 text-info" />
                    <span>{t('appraiser.assignmentDetail.previewTitleReport')}</span>
                  </h3>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPreview(false)}
                  >
                    {t('actions.close')}
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm tabular-nums">
                  {shopExpectedPrice != null && (
                    <>
                      <span className="text-muted-foreground">
                        {formatVnd(shopExpectedPrice, i18n.language)}
                      </span>
                      <ArrowRight aria-hidden="true" className="size-3.5 text-muted-foreground" />
                    </>
                  )}
                  <span className="text-base font-semibold text-foreground">
                    {parsedAssessedValue > 0
                      ? formatVnd(parsedAssessedValue, i18n.language)
                      : '—'}
                  </span>
                </div>
                {descriptionValue && (
                  <p className="text-sm leading-6 whitespace-pre-wrap text-foreground">
                    {descriptionValue}
                  </p>
                )}
                {DETAIL_FIELDS.some((key) => details[key]?.trim()) && (
                  <dl className="grid gap-3 sm:grid-cols-2">
                    {DETAIL_FIELDS.filter((key) => details[key]?.trim()).map((key) => (
                      <div key={key} className="rounded-lg border border-border bg-card p-3">
                        <dt className="text-xs font-semibold text-muted-foreground">
                          {t(`appraiser.checklist.detailLabels.${key}`)}
                        </dt>
                        <dd className="mt-1 text-sm leading-6 whitespace-pre-wrap text-foreground">
                          {details[key]}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
                <StructuredAssessmentView conditionAssessment={serializedCondition} />
              </section>
            )}

            <div className="appraisal-sticky-bar">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowPreview((current) => !current)}
              >
                <Eye aria-hidden="true" className="size-4" />
                <span>{t('appraiser.assignmentDetail.previewReport')}</span>
              </Button>

              <div className="flex items-center gap-2 flex-wrap">
                {mobileStep !== 'product' && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      const currentIdx = MOBILE_STEPS.indexOf(mobileStep)
                      if (currentIdx > 0) {
                        setMobileStep(MOBILE_STEPS[currentIdx - 1])
                      }
                    }}
                  >
                    {t('appraiser.assignmentDetail.backButton') || 'Quay lại'}
                  </Button>
                )}

                {mobileStep !== 'conclusion' ? (
                  <Button
                    type="button"
                    onClick={() => {
                      const currentIdx = MOBILE_STEPS.indexOf(mobileStep)
                      if (currentIdx < MOBILE_STEPS.length - 1) {
                        setMobileStep(MOBILE_STEPS[currentIdx + 1])
                      }
                    }}
                  >
                    {t('appraiser.assignmentDetail.nextButton') || 'Tiếp theo'}
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    disabled={submitMutation.isPending || isUploadingEvidence}
                    className="min-h-11"
                  >
                    {isUploadingEvidence
                      ? t('appraiser.assignmentDetail.uploadingEvidence')
                      : submitMutation.isPending
                        ? t('appraiser.assignmentDetail.submitting')
                        : t('appraiser.assignmentDetail.submitReport')}
                  </Button>
                )}
              </div>
            </div>
          </form>
        )}

        {assignment.status === 'IN_PROGRESS' &&
          reports.filter((report) => report.status === 'REJECTED').length >= 3 && (
            <p role="status" className="appraisal-notice">
              {t('appraiser.assignmentDetail.rejectionLimit')}
            </p>
          )}

        {blocker.state === 'blocked' && (
          <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-4">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="report-leave-title"
              className="w-full max-w-md rounded-xl border border-border bg-card p-5 shadow-lg sm:p-6"
            >
              <h2 id="report-leave-title" className="text-xl font-semibold">
                {t('appraiser.assignmentDetail.leaveTitle')}
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {t('appraiser.assignmentDetail.leaveDescription')}
              </p>
              <div className="mt-6 flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => blocker.reset()}>
                  {t('appraiser.assignmentDetail.stay')}
                </Button>
                <Button type="button" variant="destructive" onClick={() => blocker.proceed()}>
                  {t('appraiser.assignmentDetail.leave')}
                </Button>
              </div>
            </section>
          </div>
        )}
      </div>
    </AppraiserPageShell>
  )
}
