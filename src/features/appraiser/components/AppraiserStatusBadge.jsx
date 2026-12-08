import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

const statusTone = {
  // Waiting for seller / admin / counterparty action -> amber
  PENDING: 'waiting',
  SUBMITTED: 'waiting',
  AWAITING_REVIEW: 'waiting',
  // Active / Open / In progress -> blue
  OPEN: 'info',
  ASSIGNED: 'info',
  IN_PROGRESS: 'info',
  BASIC: 'info',
  EARNED: 'info',
  // Completed / Accepted / Active -> green
  ACTIVE: 'success',
  ACCEPTED: 'success',
  COMPLETED: 'success',
  PAID: 'success',
  ADVANCED: 'success',
  // Cancelled / Expired / Withdrawn / Inactive -> gray
  CANCELLED: 'neutral',
  EXPIRED: 'neutral',
  WITHDRAWN: 'neutral',
  INACTIVE: 'neutral',
  NOT_REGISTERED: 'neutral',
  UNVERIFIED: 'neutral',
  // Rejected / Revision requested / Suspended -> soft red
  REJECTED: 'restricted',
  REVISION_REQUESTED: 'restricted',
  SUSPENDED: 'restricted',
}

/** @param {{ domain: string, status?: string|null, size?: 'sm'|'md', className?: string }} props */
export function AppraiserStatusBadge({ domain, status, size = 'md', className }) {
  const { t } = useTranslation()
  const key = typeof status === 'string' ? status : 'UNKNOWN'
  const labelKey = `appraiser.status.${domain}.${key}`
  const label = t(labelKey, { defaultValue: t('appraiser.status.unknown') })
  const tone = statusTone[key]

  return (
    <span
      className={cn(
        'appraisal-status',
        tone && `appraisal-status-${tone}`,
        size === 'sm' ? 'min-h-6 px-2 py-0.5 text-[11px]' : 'min-h-7 px-2.5 py-1 text-xs',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn('appraisal-status-dot', tone && `appraisal-status-dot-${tone}`)}
      />
      <span>{label}</span>
    </span>
  )
}
