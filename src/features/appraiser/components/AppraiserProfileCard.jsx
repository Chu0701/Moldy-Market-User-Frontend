import { ArrowUpRight, Award, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { UserAvatar } from '@/components/common/UserAvatar'

/**
 * Displays the assigned appraiser's reputation, completed count, specialties, and public profile link.
 * @param {{
 *   profileId?: string | null,
 *   name?: string | null,
 *   avatarUrl?: string | null,
 *   rating?: number | string | null,
 *   reviewCount?: number | null,
 *   completedCount?: number | null,
 *   specialties?: string[] | null,
 * }} props
 */
export function AppraiserProfileCard({
  profileId,
  name,
  avatarUrl,
  rating,
  reviewCount,
  completedCount,
  specialties = [],
}) {
  const { t } = useTranslation()
  const displayName = name || t('appraiser.roleName')
  const numericRating = rating != null ? Number(rating) : null

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <h2 className="text-xs font-semibold text-muted-foreground">
        {t('sellerAppraisals.assignedAppraiser')}
      </h2>
      <div className="flex items-start gap-3">
        <UserAvatar src={avatarUrl} name={displayName} size="lg" />
        <div className="min-w-0 flex-1 space-y-1">
          <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
            {numericRating != null && Number.isFinite(numericRating) && (
              <span className="inline-flex items-center gap-1 font-medium text-foreground tabular-nums">
                <Star aria-hidden="true" className="size-3.5 fill-warning text-warning" />
                {numericRating.toFixed(1)}
                {typeof reviewCount === 'number' && (
                  <span className="font-normal text-muted-foreground">({reviewCount})</span>
                )}
              </span>
            )}
            {typeof completedCount === 'number' && (
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Award aria-hidden="true" className="size-3.5" />
                {t('appraiserDirectory.completed', { count: completedCount })}
              </span>
            )}
          </div>
        </div>
      </div>

      {Array.isArray(specialties) && specialties.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {specialties.slice(0, 5).map((item) => (
            <span
              key={item}
              className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 text-xs text-muted-foreground"
            >
              {item}
            </span>
          ))}
        </div>
      )}

      {profileId && (
        <Link
          to={`/appraisers/${encodeURIComponent(profileId)}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-foreground underline underline-offset-4 hover:text-muted-foreground"
        >
          <span>{t('appraiserDirectory.profile')}</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5" />
        </Link>
      )}
    </section>
  )
}
