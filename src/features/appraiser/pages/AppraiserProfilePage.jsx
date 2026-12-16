import { useQueryClient } from '@tanstack/react-query'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  BadgeCheck,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Coins,
  Info,
  Loader2,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Button } from '@/components/ui/button'
import { useConfirm } from '@/components/confirmation/confirmContext'
import { AppraiserPageShell } from '@/features/appraiser/components/AppraiserPageShell'
import { AppraiserProfilePreviewCard } from '@/features/appraiser/components/AppraiserProfilePreviewCard'
import { AppraiserStatusBadge } from '@/features/appraiser/components/AppraiserStatusBadge'
import { AvatarDropzone } from '@/features/appraiser/components/AvatarDropzone'
import { CategoryChipPicker } from '@/features/appraiser/components/CategoryChipPicker'
import {
  useDeactivateMyAppraiserProfile,
  useMyAppraiserProfile,
  useMyAppraiserStatus,
  useReactivateMyAppraiserProfile,
  useRegisterAsAppraiser,
  useUpdateMyAppraiserProfile,
} from '@/features/appraiser/hooks/useAppraiserData'
import { appraiserProfileSchema } from '@/features/appraiser/schemas/appraiserSchemas'
import { meQueryKey, useSession } from '@/features/auth/hooks/useSession'
import { useCategories } from '@/features/marketplace/hooks/useCategories'
import { cn } from '@/lib/utils'
import { uploadMediaFile } from '@/services/files/fileUploadService'

const BIO_MIN_LENGTH = 10
const BIO_MAX_LENGTH = 1000
const MAX_CATEGORIES = 10
const EMPTY_CATEGORY_IDS = []

function flattenCategories(categories = []) {
  return categories.flatMap((category) => [category, ...flattenCategories(category.children ?? [])])
}

function getMutationErrorKey(error) {
  const errors = {
    APPRAISER_ALREADY_REGISTERED: 'appraiser.errors.alreadyRegistered',
    APPRAISER_CATEGORY_NOT_FOUND: 'appraiser.errors.categoryChanged',
    APPRAISER_STATUS_INVALID_FOR_UPDATE: 'appraiser.errors.statusChanged',
  }
  return errors[error?.code] ?? 'appraiser.errors.submitFailed'
}

const STATUS_BANNER_TONES = {
  NOT_REGISTERED: {
    container: 'border-border bg-surface-subtle',
    icon: Info,
    iconColor: 'text-muted-foreground',
  },
  PENDING: {
    container: 'border-warning/25 bg-warning/10',
    icon: Clock3,
    iconColor: 'text-warning',
  },
  ACTIVE: {
    container: 'border-success/25 bg-success/10',
    icon: CheckCircle2,
    iconColor: 'text-success',
  },
  REJECTED: {
    container: 'border-destructive/25 bg-destructive/10',
    icon: CircleAlert,
    iconColor: 'text-destructive',
  },
  SUSPENDED: {
    container: 'border-destructive/25 bg-destructive/10',
    icon: CircleAlert,
    iconColor: 'text-destructive',
  },
  INACTIVE: {
    container: 'border-border bg-muted/60',
    icon: Info,
    iconColor: 'text-muted-foreground',
  },
}

export function AppraiserProfilePage() {
  const { t } = useTranslation()
  const { confirm } = useConfirm()
  const queryClient = useQueryClient()
  const { profileQuery: sessionQuery } = useSession()
  const sessionProfile = sessionQuery.data
  const userId = sessionProfile?.id
  const syncedRoleForUserRef = useRef('')
  const profileQuery = useMyAppraiserProfile(userId)
  const statusQuery = useMyAppraiserStatus(userId, profileQuery.isSuccess)
  const categoriesQuery = useCategories()
  const registerMutation = useRegisterAsAppraiser(userId)
  const updateMutation = useUpdateMyAppraiserProfile(userId)
  const deactivateMutation = useDeactivateMyAppraiserProfile(userId)
  const reactivateMutation = useReactivateMyAppraiserProfile(userId)

  const [actionMessage, setActionMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const [justRegistered, setJustRegistered] = useState(false)
  const [avatarFile, setAvatarFile] = useState(null)
  const [uploadedAvatarFileId, setUploadedAvatarFileId] = useState('')
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)

  const { register, handleSubmit, reset, setValue, control, formState } = useForm({
    resolver: zodResolver(appraiserProfileSchema),
    mode: 'onTouched',
    defaultValues: { bio: '', categoryIds: [], avatarUrl: '' },
  })

  // Keep categoryIds registered with RHF so zodResolver validates array updates cleanly.
  useEffect(() => {
    register('categoryIds')
  }, [register])

  const watchedBio = useWatch({ control, name: 'bio' }) ?? ''
  const watchedCategoryIds = useWatch({ control, name: 'categoryIds' }) ?? EMPTY_CATEGORY_IDS
  const watchedAvatarUrl = useWatch({ control, name: 'avatarUrl' }) ?? ''

  const categoriesTree = useMemo(() => categoriesQuery.data ?? [], [categoriesQuery.data])
  const flatCategories = useMemo(() => flattenCategories(categoriesTree), [categoriesTree])
  const categoryById = useMemo(
    () => new Map(flatCategories.map((category) => [category.id, category])),
    [flatCategories],
  )

  const noProfile =
    profileQuery.isError &&
    profileQuery.error?.code === 'APPRAISER_PROFILE_NOT_FOUND' &&
    profileQuery.error?.status === 404

  useEffect(() => {
    if (profileQuery.data && !formState.isDirty) {
      reset({
        bio: profileQuery.data.bio ?? '',
        categoryIds: profileQuery.data.categories?.map((category) => category.categoryId) ?? [],
        avatarUrl: profileQuery.data.avatarUrl ?? '',
      })
    }
  }, [formState.isDirty, profileQuery.data, reset])

  const localAvatarPreviewUrl = useMemo(() => {
    if (!avatarFile || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      return ''
    }
    return URL.createObjectURL(avatarFile)
  }, [avatarFile])

  useEffect(() => {
    return () => {
      if (
        localAvatarPreviewUrl &&
        typeof URL !== 'undefined' &&
        typeof URL.revokeObjectURL === 'function'
      ) {
        URL.revokeObjectURL(localAvatarPreviewUrl)
      }
    }
  }, [localAvatarPreviewUrl])

  async function submitProfile(values) {
    setActionMessage('')
    setActionError('')
    try {
      let payload = values
      if (avatarFile) {
        setIsUploadingAvatar(true)
        let fileId = uploadedAvatarFileId
        if (!fileId) {
          const uploaded = await uploadMediaFile({
            file: avatarFile,
            purpose: 'USER_AVATAR',
            allowVideo: false,
            resolveDownloadUrl: false,
          })
          fileId = uploaded.fileId
          setUploadedAvatarFileId(fileId)
        }
        payload = { ...values, avatarUrl: '', avatarFileId: fileId }
      }
      if (noProfile) {
        await registerMutation.mutateAsync(payload)
        setJustRegistered(true)
        setActionMessage('appraiser.messages.registrationSent')
      } else {
        await updateMutation.mutateAsync(payload)
        setActionMessage('appraiser.messages.profileSaved')
      }
      reset(values)
      setAvatarFile(null)
      setUploadedAvatarFileId('')
    } catch (error) {
      if (error?.code === 'APPRAISER_ALREADY_REGISTERED') {
        await profileQuery.refetch()
      }
      setActionError(getMutationErrorKey(error))
    } finally {
      setIsUploadingAvatar(false)
    }
  }

  function changeStatus(action, mutation) {
    setActionError('')
    setActionMessage('')
    const key = 'confirmation.appraiserProfile.' + action
    void confirm({
      title: t(key + '.title'),
      description: t(key + '.description'),
      targetLabel: sessionProfile?.fullName,
      severity: 'warning',
      confirmText: t('appraiser.profile.' + action),
      onConfirm: async () => {
        await mutation.mutateAsync()
        setActionMessage(
          action === 'deactivate'
            ? 'appraiser.messages.deactivated'
            : 'appraiser.messages.reactivated',
        )
      },
      getErrorMessage: (error) => t(getMutationErrorKey(error)),
    })
  }

  const isMutating =
    registerMutation.isPending ||
    updateMutation.isPending ||
    deactivateMutation.isPending ||
    reactivateMutation.isPending ||
    isUploadingAvatar

  const status = noProfile
    ? 'NOT_REGISTERED'
    : (statusQuery.data?.status ?? profileQuery.data?.status ?? 'PENDING')
  const canEdit = status === 'ACTIVE'
  const canRegister = noProfile
  const showForm = canRegister || (canEdit && Boolean(profileQuery.data))

  // Refresh /users/me once when the appraiser profile becomes ACTIVE so newly granted APPRAISER role unlocks sidebar links.
  useEffect(() => {
    if (
      status === 'ACTIVE' &&
      userId &&
      sessionProfile &&
      !sessionProfile.roles?.includes('APPRAISER') &&
      syncedRoleForUserRef.current !== userId
    ) {
      syncedRoleForUserRef.current = userId
      void queryClient.invalidateQueries({ queryKey: meQueryKey })
    }
  }, [queryClient, sessionProfile, status, userId])

  const bioTrimmedLength = watchedBio.trim().length
  const bioCharacterCount = watchedBio.length
  const selectedCategoryObjects = useMemo(() => {
    if (showForm) {
      return watchedCategoryIds
        .map((id) => {
          const matched = categoryById.get(id)
          if (matched) return { id: matched.id, name: matched.name }
          const fromProfile = profileQuery.data?.categories?.find((c) => c.categoryId === id)
          return fromProfile ? { id: fromProfile.categoryId, name: fromProfile.categoryName } : null
        })
        .filter(Boolean)
    }
    return (
      profileQuery.data?.categories?.map((category) => ({
        id: category.categoryId,
        name: category.categoryName,
      })) ?? []
    )
  }, [categoryById, profileQuery.data?.categories, showForm, watchedCategoryIds])

  const previewAvatarSrc = showForm
    ? localAvatarPreviewUrl || watchedAvatarUrl || sessionProfile?.avatarUrl || ''
    : profileQuery.data?.avatarUrl || sessionProfile?.avatarUrl || ''

  const previewBio = showForm ? watchedBio : (profileQuery.data?.bio ?? '')
  const previewName = profileQuery.data?.fullName || sessionProfile?.fullName || ''

  const isBioReady = bioTrimmedLength >= BIO_MIN_LENGTH && bioCharacterCount <= BIO_MAX_LENGTH
  const isCategoriesReady =
    watchedCategoryIds.length >= 1 && watchedCategoryIds.length <= MAX_CATEGORIES
  const isSubmitBlocked = !isBioReady || !isCategoriesReady || categoriesQuery.isError

  const submitLockReason = useMemo(() => {
    if (!isBioReady && !isCategoriesReady) {
      return t('appraiser.profile.lockReasonBoth')
    }
    if (!isBioReady) {
      return t('appraiser.profile.lockReasonBio')
    }
    if (!isCategoriesReady) {
      return t('appraiser.profile.lockReasonCategories')
    }
    return ''
  }, [isBioReady, isCategoriesReady, t])

  const bannerTone = STATUS_BANNER_TONES[status] ?? STATUS_BANNER_TONES.NOT_REGISTERED
  const BannerIcon = bannerTone.icon

  const pageTitle = canRegister
    ? t('appraiser.profile.registerPageTitle')
    : t('appraiser.profile.title')
  const pageDescription = canRegister
    ? t('appraiser.profile.registerPageDescription')
    : t('appraiser.profile.description')

  const roleBenefits = [
    {
      icon: ShieldCheck,
      title: t('appraiser.profile.intro.verifyTitle'),
      description: t('appraiser.profile.intro.verifyDesc'),
    },
    {
      icon: Coins,
      title: t('appraiser.profile.intro.earnTitle'),
      description: t('appraiser.profile.intro.earnDesc'),
    },
    {
      icon: BadgeCheck,
      title: t('appraiser.profile.intro.reviewTitle'),
      description: t('appraiser.profile.intro.reviewDesc'),
    },
  ]

  function handleResetEdit() {
    if (!profileQuery.data) return
    reset({
      bio: profileQuery.data.bio ?? '',
      categoryIds: profileQuery.data.categories?.map((category) => category.categoryId) ?? [],
      avatarUrl: profileQuery.data.avatarUrl ?? '',
    })
    setAvatarFile(null)
    setUploadedAvatarFileId('')
    setActionError('')
  }

  return (
    <AppraiserPageShell title={pageTitle} description={pageDescription}>
      {profileQuery.isPending ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground"
        >
          <Loader2 aria-hidden="true" className="size-4 animate-spin" />
          <span>{t('appraiser.profile.loading')}</span>
        </div>
      ) : profileQuery.isError && !noProfile ? (
        <ErrorState
          title={t('appraiser.profile.errorTitle')}
          description={t('appraiser.profile.errorDescription')}
          onRetry={() => void profileQuery.refetch()}
          isRetrying={profileQuery.isFetching}
        />
      ) : (
        <div className="space-y-6">
          {/* Always-visible profile status banner */}
          <section
            aria-label={t('appraiser.profile.statusLabel')}
            className={cn(
              'flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:p-5',
              bannerTone.container,
            )}
          >
            <div className="flex items-start gap-3">
              <BannerIcon
                aria-hidden="true"
                className={cn('mt-0.5 size-5 shrink-0', bannerTone.iconColor)}
              />
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">
                    {t('appraiser.profile.statusLabel')}
                  </span>
                  <AppraiserStatusBadge domain="appraiser" status={status} />
                  {statusQuery.data?.verificationLevel && (
                    <AppraiserStatusBadge
                      domain="verification"
                      status={statusQuery.data.verificationLevel}
                    />
                  )}
                </div>

                {status === 'NOT_REGISTERED' && (
                  <p className="text-sm leading-6 text-muted-foreground">
                    {t('appraiser.profile.notRegisteredNotice')}
                  </p>
                )}
                {status === 'PENDING' && (
                  <p className="text-sm leading-6 text-foreground/90">
                    {t('appraiser.profile.pendingNotice')}
                  </p>
                )}
                {status === 'ACTIVE' && (
                  <p className="text-sm leading-6 text-foreground/90">
                    {t('appraiser.profile.activeNotice')}
                  </p>
                )}
                {status === 'INACTIVE' && (
                  <p className="text-sm leading-6 text-muted-foreground">
                    {t('appraiser.profile.inactiveNotice')}
                  </p>
                )}
                {status === 'REJECTED' && (
                  <div className="space-y-1 text-sm leading-6">
                    <p className="font-medium text-destructive">
                      {t('appraiser.profile.rejectedNotice')}
                    </p>
                    {statusQuery.data?.rejectionReason && (
                      <p className="text-foreground/90">
                        {t('appraiser.profile.reasonLabel', {
                          reason: statusQuery.data.rejectionReason,
                        })}
                      </p>
                    )}
                  </div>
                )}
                {status === 'SUSPENDED' && (
                  <div className="space-y-1 text-sm leading-6">
                    <p className="text-foreground/90">
                      {statusQuery.data?.suspensionReason || t('appraiser.profile.suspendedNotice')}
                    </p>
                    {statusQuery.data?.suspensionUntil && (
                      <p className="text-xs text-muted-foreground">
                        {t('appraiser.profile.suspendedUntil', {
                          date: statusQuery.data.suspensionUntil,
                        })}
                      </p>
                    )}
                  </div>
                )}
                {statusQuery.isError && !noProfile && (
                  <p role="alert" className="text-xs font-medium text-destructive">
                    {t('appraiser.profile.statusLoadError')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {status === 'ACTIVE' && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={isMutating}
                  onClick={() => changeStatus('deactivate', deactivateMutation)}
                >
                  {deactivateMutation.isPending
                    ? t('appraiser.profile.saving')
                    : t('appraiser.profile.deactivate')}
                </Button>
              )}
              {status === 'INACTIVE' && (
                <Button
                  type="button"
                  size="sm"
                  disabled={isMutating}
                  onClick={() => changeStatus('reactivate', reactivateMutation)}
                >
                  {reactivateMutation.isPending
                    ? t('appraiser.profile.saving')
                    : t('appraiser.profile.reactivate')}
                </Button>
              )}
            </div>
          </section>

          {/* Post-submission confirmation banner */}
          {justRegistered && (
            <section
              role="status"
              className="flex items-start gap-3 rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success sm:p-5"
            >
              <CheckCircle2 aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              <div className="space-y-1">
                <p className="font-semibold">{t('appraiser.profile.submittedHeadline')}</p>
                <p className="text-foreground/85">{t('appraiser.profile.submittedNextSteps')}</p>
              </div>
            </section>
          )}

          {actionMessage && !justRegistered && (
            <p
              role="status"
              className="rounded-xl border border-success/25 bg-success/10 px-4 py-3 text-sm font-medium text-success"
            >
              {t(actionMessage)}
            </p>
          )}
          {actionError && (
            <p
              role="alert"
              className="rounded-xl border border-destructive/25 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
            >
              {t(actionError)}
            </p>
          )}

          {/* Onboarding role overview for first-time registrants */}
          {canRegister && (
            <section
              aria-label={t('appraiser.profile.intro.heading')}
              className="grid gap-3 sm:grid-cols-3"
            >
              {roleBenefits.map(({ icon: Icon, title, description }) => (
                <div key={title} className="rounded-xl border border-border bg-card p-4 shadow-2xs">
                  <span
                    aria-hidden="true"
                    className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface-subtle text-foreground"
                  >
                    <Icon className="size-4" />
                  </span>
                  <h2 className="mt-3 font-sans text-sm font-semibold text-foreground">{title}</h2>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
                </div>
              ))}
            </section>
          )}

          {canRegister && categoriesQuery.isSuccess && flatCategories.length === 0 ? (
            <EmptyState
              title={t('appraiser.profile.noCategoriesTitle')}
              description={t('appraiser.profile.noCategoriesDescription')}
            />
          ) : showForm ? (
            <div className="appraiser-profile-grid">
              <form
                noValidate
                className="appraiser-profile-form"
                onSubmit={handleSubmit(submitProfile)}
                aria-busy={isMutating}
              >
                <div className="border-b border-border pb-4">
                  <p className="text-sm leading-6 text-muted-foreground">
                    {t(
                      canRegister
                        ? 'appraiser.profile.registerFormNote'
                        : 'appraiser.profile.editFormNote',
                    )}
                  </p>
                </div>

                {/* Professional Bio */}
                <div className="grid gap-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <label htmlFor="appraiser-bio" className="text-sm font-medium text-foreground">
                      {t('appraiser.profile.bio')}{' '}
                      <span aria-hidden="true" className="text-destructive">
                        *
                      </span>
                    </label>
                    <span
                      aria-live="polite"
                      className={cn(
                        'text-xs font-medium tabular-nums',
                        bioCharacterCount > BIO_MAX_LENGTH || (formState.errors.bio && !isBioReady)
                          ? 'text-destructive'
                          : bioTrimmedLength >= BIO_MIN_LENGTH
                            ? 'text-success'
                            : 'text-muted-foreground',
                      )}
                    >
                      {t('appraiser.profile.bioCounter', {
                        count: bioCharacterCount.toLocaleString('vi-VN'),
                        max: BIO_MAX_LENGTH.toLocaleString('vi-VN'),
                      })}
                    </span>
                  </div>

                  <textarea
                    id="appraiser-bio"
                    rows={5}
                    maxLength={BIO_MAX_LENGTH}
                    placeholder={t('appraiser.profile.bioPlaceholder')}
                    aria-required="true"
                    aria-invalid={Boolean(formState.errors.bio)}
                    aria-describedby={
                      formState.errors.bio ? 'appraiser-bio-error' : 'appraiser-bio-checklist'
                    }
                    className={cn(
                      'w-full resize-y rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm leading-6 text-foreground shadow-2xs transition-[border-color,box-shadow] duration-150 outline-none placeholder:text-muted-foreground hover:border-foreground/35 focus-visible:border-foreground/75 focus-visible:ring-2 focus-visible:ring-ring',
                      formState.errors.bio &&
                        'border-destructive focus-visible:border-destructive focus-visible:ring-destructive/25',
                    )}
                    {...register('bio')}
                  />

                  {formState.errors.bio && (
                    <p
                      id="appraiser-bio-error"
                      role="alert"
                      className="text-xs font-medium text-destructive"
                    >
                      {t(formState.errors.bio.message)}
                    </p>
                  )}

                  <div
                    id="appraiser-bio-checklist"
                    className="flex items-start gap-2 rounded-lg border border-border/70 bg-surface-subtle px-3 py-2.5 text-xs leading-5 text-muted-foreground"
                  >
                    <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                    <p>{t('appraiser.profile.bioChecklistTip')}</p>
                  </div>
                </div>

                {/* Expertise Categories Chip Picker */}
                <div className="grid gap-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-foreground">
                      {t('appraiser.profile.categories')}{' '}
                      <span aria-hidden="true" className="text-destructive">
                        *
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {t('appraiser.profile.categoriesHint')}
                    </span>
                  </div>

                  {categoriesQuery.isPending ? (
                    <p role="status" className="text-sm text-muted-foreground">
                      {t('appraiser.profile.categoriesLoading')}
                    </p>
                  ) : categoriesQuery.isError ? (
                    <ErrorState
                      title={t('appraiser.profile.categoriesErrorTitle')}
                      description={t('appraiser.profile.categoriesErrorDescription')}
                      onRetry={() => void categoriesQuery.refetch()}
                      isRetrying={categoriesQuery.isFetching}
                    />
                  ) : (
                    <CategoryChipPicker
                      categoriesTree={categoriesTree}
                      selectedIds={watchedCategoryIds}
                      maxSelections={MAX_CATEGORIES}
                      disabled={isMutating}
                      invalid={Boolean(formState.errors.categoryIds)}
                      errorMessage={
                        formState.errors.categoryIds
                          ? t(formState.errors.categoryIds.message)
                          : undefined
                      }
                      onChange={(nextIds) => {
                        setValue('categoryIds', nextIds, {
                          shouldDirty: true,
                          shouldTouch: true,
                          shouldValidate: true,
                        })
                      }}
                    />
                  )}
                </div>

                {/* Avatar Upload Dropzone */}
                <div className="grid gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-sm font-medium text-foreground">
                      {t('appraiser.profile.avatarSectionLabel')}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ({t('appraiser.profile.optionalTag')})
                    </span>
                  </div>

                  <AvatarDropzone
                    file={avatarFile}
                    existingUrl={watchedAvatarUrl}
                    userName={previewName}
                    disabled={isMutating}
                    onFileSelect={(pickedFile) => {
                      setAvatarFile(pickedFile)
                      setUploadedAvatarFileId('')
                    }}
                    onClearAll={() => {
                      setAvatarFile(null)
                      setUploadedAvatarFileId('')
                      setValue('avatarUrl', '', {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }}
                    avatarUrlProps={register('avatarUrl')}
                    avatarUrlError={
                      formState.errors.avatarUrl ? t(formState.errors.avatarUrl.message) : undefined
                    }
                  />
                </div>

                {/* Action row */}
                <div className="space-y-2.5 border-t border-border pt-5">
                  {submitLockReason && !isMutating && (
                    <p className="text-xs text-muted-foreground">{submitLockReason}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="submit"
                      size="lg"
                      disabled={isMutating || isSubmitBlocked}
                      className="min-h-11 px-6 font-semibold"
                    >
                      {isMutating && <Loader2 aria-hidden="true" className="size-4 animate-spin" />}
                      <span>
                        {isUploadingAvatar
                          ? t('appraiser.profile.uploadingAvatar')
                          : isMutating
                            ? t('appraiser.profile.saving')
                            : t(
                                canRegister
                                  ? 'appraiser.profile.submitRegistration'
                                  : 'appraiser.profile.save',
                              )}
                      </span>
                    </Button>

                    {canRegister ? (
                      <Button
                        asChild
                        type="button"
                        size="lg"
                        variant="outline"
                        className="min-h-11"
                      >
                        <Link to="/">{t('appraiser.profile.cancelAction')}</Link>
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="lg"
                        variant="outline"
                        disabled={isMutating || (!formState.isDirty && !avatarFile)}
                        onClick={handleResetEdit}
                        className="min-h-11"
                      >
                        {t('appraiser.profile.discardChanges')}
                      </Button>
                    )}

                    {formState.isDirty && !isMutating && (
                      <p className="text-xs text-muted-foreground">
                        {t('appraiser.profile.unsavedNotice')}
                      </p>
                    )}
                  </div>
                </div>
              </form>

              <AppraiserProfilePreviewCard
                fullName={previewName}
                avatarSrc={previewAvatarSrc}
                status={status}
                verificationLevel={statusQuery.data?.verificationLevel}
                bio={previewBio}
                selectedCategories={selectedCategoryObjects}
                profileData={profileQuery.data}
              />
            </div>
          ) : profileQuery.data ? (
            <div className="appraiser-profile-grid">
              <section className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-2xs sm:p-6">
                <h2 className="font-sans text-base font-semibold text-foreground">
                  {t('appraiser.profile.detailsTitle')}
                </h2>
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium text-muted-foreground">
                      {t('appraiser.profile.name')}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-foreground">
                      {profileQuery.data.fullName || '—'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium text-muted-foreground">
                      {t('appraiser.profile.expertise')}
                    </dt>
                    <dd className="mt-1.5 flex flex-wrap gap-1.5">
                      {profileQuery.data.categories?.length ? (
                        profileQuery.data.categories.map((category) => (
                          <span
                            key={category.categoryId}
                            className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-foreground"
                          >
                            {category.categoryName}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm text-muted-foreground">—</span>
                      )}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium text-muted-foreground">
                      {t('appraiser.profile.bio')}
                    </dt>
                    <dd className="mt-1 text-sm leading-6 break-words whitespace-pre-line text-foreground/90">
                      {profileQuery.data.bio || '—'}
                    </dd>
                  </div>
                </dl>
                <p className="border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
                  {t('appraiser.profile.readOnlyNotice')}
                </p>
              </section>

              <AppraiserProfilePreviewCard
                fullName={previewName}
                avatarSrc={previewAvatarSrc}
                status={status}
                verificationLevel={statusQuery.data?.verificationLevel}
                bio={previewBio}
                selectedCategories={selectedCategoryObjects}
                profileData={profileQuery.data}
              />
            </div>
          ) : null}
        </div>
      )}
    </AppraiserPageShell>
  )
}
