import { Award, ExternalLink, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { UserAvatar } from '@/components/common/UserAvatar'
import { AppraiserStatusBadge } from '@/features/appraiser/components/AppraiserStatusBadge'

/**
 * Live expert profile preview card showing how buyers and sellers see the appraiser.
 *
 * @param {{
 *   fullName?: string,
 *   avatarSrc?: string,
 *   status: string,
 *   verificationLevel?: string | null,
 *   bio?: string,
 *   selectedCategories?: Array<{ id: string, name: string }>,
 *   profileData?: {
 *     id?: string,
 *     totalCompletedAppraisals?: number,
 *     averageRating?: number | null,
 *     reviewCount?: number | null,
 *   } | null,
 * }} props
 */
export function AppraiserProfilePreviewCard({
  fullName,
  avatarSrc,
  status,
  verificationLevel,
  bio,
  selectedCategories = [],
  profileData,
}) {
  const { t } = useTranslation()
  const displayName = fullName || t('appraiser.workspaceShortLabel')
  const trimmedBio = (bio ?? '').trim()
  const isActive = status === 'ACTIVE'

  return (
    <aside className="appraiser-preview-card">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border pb-3">
        <p className="text-xs font-semibold whitespace-nowrap text-muted-foreground">
          {t(isActive ? 'appraiser.profile.publicCardTitle' : 'appraiser.profile.livePreviewTitle')}
        </p>
        {isActive && profileData?.id && (
          <Link
            to={`/appraisers/${profileData.id}`}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium whitespace-nowrap text-foreground underline-offset-4 hover:underline"
          >
            <span>{t('appraiser.profile.viewPublicProfile')}</span>
            <ExternalLink aria-hidden="true" className="size-3" />
          </Link>
        )}
      </div>

      <div className="mt-4 flex items-start gap-3">
        <UserAvatar src={avatarSrc} name={displayName} size="lg" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="truncate text-base font-semibold text-foreground">{displayName}</p>
          <div className="flex flex-wrap items-center gap-1.5">
            <AppraiserStatusBadge domain="appraiser" status={status} size="sm" />
            {verificationLevel && (
              <AppraiserStatusBadge domain="verification" status={verificationLevel} size="sm" />
            )}
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-2 border-t border-border pt-4">
        <p className="text-xs font-medium text-muted-foreground">
          {t('appraiser.profile.expertise')}
        </p>
        {selectedCategories.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {selectedCategories.map((category) => (
              <span
                key={category.id}
                className="inline-flex items-center rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-foreground"
              >
                {category.name}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">
            {t('appraiser.profile.previewEmptyCategories')}
          </p>
        )}
      </div>

      <div className="mt-4 space-y-1.5 border-t border-border pt-4">
        <p className="text-xs font-medium text-muted-foreground">{t('appraiser.profile.bio')}</p>
        {trimmedBio ? (
          <p className="line-clamp-5 text-sm leading-6 break-words whitespace-pre-line text-foreground/90">
            {trimmedBio}
          </p>
        ) : (
          <p className="text-xs leading-5 text-muted-foreground">
            {t('appraiser.profile.previewEmptyBio')}
          </p>
        )}
      </div>

      {profileData && (
        <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4">
          <div className="rounded-lg bg-surface-subtle p-2.5">
            <dt className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Award aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">{t('appraiser.profile.completedShort')}</span>
            </dt>
            <dd className="mt-1 text-base font-semibold text-foreground tabular-nums">
              {profileData.totalCompletedAppraisals ?? 0}
            </dd>
          </div>
          <div className="rounded-lg bg-surface-subtle p-2.5">
            <dt className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Star aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">{t('appraiser.profile.ratingShort')}</span>
            </dt>
            <dd className="mt-1 text-base font-semibold text-foreground tabular-nums">
              {profileData.averageRating ?? '—'}{' '}
              <span className="text-xs font-normal text-muted-foreground">
                ({profileData.reviewCount ?? 0})
              </span>
            </dd>
          </div>
        </dl>
      )}
    </aside>
  )
}
