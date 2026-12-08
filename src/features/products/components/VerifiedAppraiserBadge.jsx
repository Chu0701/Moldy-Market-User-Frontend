import { BadgeCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

export function VerifiedAppraiserBadge({ iconOnly = false }) {
  const { t } = useTranslation()
  const label = t('products.detail.verifiedByAppraiser')

  return (
    <span
      role={iconOnly ? 'img' : undefined}
      aria-label={iconOnly ? label : undefined}
      title={iconOnly ? label : undefined}
      className={cn(
        'inline-flex items-center border border-info/30 bg-card text-info',
        iconOnly
          ? 'size-6 shrink-0 justify-center rounded-full'
          : 'gap-1 rounded-md px-2 py-1 text-xs leading-5 font-medium',
      )}
    >
      <BadgeCheck aria-hidden="true" className="size-3.5 shrink-0" />
      {!iconOnly && label}
    </span>
  )
}
