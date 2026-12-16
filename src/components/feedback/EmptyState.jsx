import { Inbox } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

/**
 * @param {{
 *   title: string,
 *   description: string,
 *   icon?: import('lucide-react').LucideIcon,
 *   className?: string,
 *   showCheckBack?: boolean,
 *   action?: import('react').ReactNode,
 * }} props
 */
export function EmptyState({
  title,
  description,
  icon: Icon = Inbox,
  className,
  showCheckBack = false,
  action = null,
}) {
  const { t } = useTranslation()

  return (
    <div
      className={cn(
        'col-span-full flex w-full min-w-0 flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface-subtle/60 px-6 py-10 text-center text-balance',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="mb-3 inline-flex size-10 items-center justify-center rounded-xl bg-muted text-foreground"
      >
        <Icon className="size-5" />
      </span>
      <h3 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      {showCheckBack && (
        <p className="mt-2 text-xs text-muted-foreground">{t('feedback.checkBack')}</p>
      )}
      {action && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{action}</div>
      )}
    </div>
  )
}
