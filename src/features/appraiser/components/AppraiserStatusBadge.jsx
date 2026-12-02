import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

const statusTone = {
  NOT_REGISTERED: {
    pill: 'border-border bg-muted text-muted-foreground',
    dot: 'bg-muted-foreground/70',
  },
  PENDING: {
    pill: 'border-warning/25 bg-warning/10 text-warning',
    dot: 'bg-warning',
  },
  OPEN: {
    pill: 'border-info/25 bg-info/10 text-info',
    dot: 'bg-info',
  },
  ASSIGNED: {
    pill: 'border-info/25 bg-info/10 text-info',
    dot: 'bg-info',
  },
  IN_PROGRESS: {
    pill: 'border-warning/25 bg-warning/10 text-warning',
    dot: 'bg-warning',
  },
  SUBMITTED: {
    pill: 'border-warning/25 bg-warning/10 text-warning',
    dot: 'bg-warning',
  },
  ACTIVE: {
    pill: 'border-success/25 bg-success/10 text-success',
    dot: 'bg-success',
  },
  ACCEPTED: {
    pill: 'border-success/25 bg-success/10 text-success',
    dot: 'bg-success',
  },
  COMPLETED: {
    pill: 'border-success/25 bg-success/10 text-success',
    dot: 'bg-success',
  },
  PAID: {
    pill: 'border-success/25 bg-success/10 text-success',
    dot: 'bg-success',
  },
  BASIC: {
    pill: 'border-info/25 bg-info/10 text-info',
    dot: 'bg-info',
  },
  ADVANCED: {
    pill: 'border-success/25 bg-success/10 text-success',
    dot: 'bg-success',
  },
  REJECTED: {
    pill: 'border-destructive/25 bg-destructive/10 text-destructive',
    dot: 'bg-destructive',
  },
  CANCELLED: {
    pill: 'border-border bg-muted text-muted-foreground',
    dot: 'bg-muted-foreground/70',
  },
  WITHDRAWN: {
    pill: 'border-border bg-muted text-muted-foreground',
    dot: 'bg-muted-foreground/70',
  },
  EXPIRED: {
    pill: 'border-border bg-muted text-muted-foreground',
    dot: 'bg-muted-foreground/70',
  },
  INACTIVE: {
    pill: 'border-border bg-muted text-muted-foreground',
    dot: 'bg-muted-foreground/70',
  },
  SUSPENDED: {
    pill: 'border-destructive/25 bg-destructive/10 text-destructive',
    dot: 'bg-destructive',
  },
  UNVERIFIED: {
    pill: 'border-border bg-muted text-muted-foreground',
    dot: 'bg-muted-foreground/70',
  },
  EARNED: {
    pill: 'border-info/25 bg-info/10 text-info',
    dot: 'bg-info',
  },
}

const DEFAULT_TONE = {
  pill: 'border-border bg-muted text-muted-foreground',
  dot: 'bg-muted-foreground/70',
}

/** @param {{ domain: string, status?: string|null, size?: 'sm'|'md', className?: string }} props */
export function AppraiserStatusBadge({ domain, status, size = 'md', className }) {
  const { t } = useTranslation()
  const key = typeof status === 'string' ? status : 'UNKNOWN'
  const labelKey = `appraiser.status.${domain}.${key}`
  const label = t(labelKey, { defaultValue: t('appraiser.status.unknown') })
  const tone = statusTone[key] ?? DEFAULT_TONE

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full border font-medium whitespace-nowrap',
        size === 'sm' ? 'min-h-6 px-2 py-0.5 text-[11px]' : 'min-h-7 px-2.5 py-1 text-xs',
        tone.pill,
        className,
      )}
    >
      <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', tone.dot)} />
      <span>{label}</span>
    </span>
  )
}
