import { CheckCircle2, CircleDot, Clock, XCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import {
  getLifecycleStepIndex,
  LIFECYCLE_STEPS,
} from '@/features/appraiser/utils/appraisalLifecycle'
import { cn } from '@/lib/utils'

/** @param {{ effectiveStatus: string, perspective?: 'seller' | 'appraiser' }} props */
export function AppraisalLifecycleStepper({ effectiveStatus, perspective = 'seller' }) {
  const { t } = useTranslation()
  const activeIndex = getLifecycleStepIndex(effectiveStatus)
  const isTerminalNegative = effectiveStatus === 'CANCELLED' || effectiveStatus === 'EXPIRED'

  if (isTerminalNegative) {
    return (
      <div
        role="status"
        className="flex items-center gap-2 rounded-xl border border-border bg-muted/60 px-4 py-3 text-sm text-muted-foreground"
      >
        <XCircle aria-hidden="true" className="size-4 shrink-0" />
        <span>
          {t(`appraiser.status.lifecycle.${effectiveStatus}`, {
            defaultValue: effectiveStatus,
          })}
        </span>
      </div>
    )
  }

  return (
    <nav aria-label={t('appraiser.lifecycle.ariaLabel')}>
      <ol className="appraisal-stepper">
        {LIFECYCLE_STEPS.map((step, index) => {
          const isCompleted = effectiveStatus === 'COMPLETED' ? index <= 4 : index < activeIndex
          const isCurrent = effectiveStatus !== 'COMPLETED' && index === activeIndex
          const isWaiting = isCurrent && step === 'AWAITING_REVIEW'

          return (
            <li
              key={step}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                'appraisal-step',
                isCompleted && 'appraisal-step-done',
                isCurrent && !isWaiting && 'appraisal-step-active',
                isWaiting && 'appraisal-step-waiting',
              )}
            >
              <span className="inline-flex items-center gap-1.5">
                {isCompleted ? (
                  <CheckCircle2 aria-hidden="true" className="size-3.5 text-success" />
                ) : isWaiting ? (
                  <Clock aria-hidden="true" className="size-3.5 text-warning" />
                ) : (
                  <CircleDot
                    aria-hidden="true"
                    className={cn('size-3.5', isCurrent ? 'text-info' : 'text-muted-foreground/60')}
                  />
                )}
                <span>
                  {index + 1}.{' '}
                  {t(
                    step === 'AWAITING_REVIEW' && perspective === 'appraiser'
                      ? 'appraiser.lifecycle.steps.AWAITING_REVIEW_APPRAISER'
                      : `appraiser.lifecycle.steps.${step}`,
                  )}
                </span>
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
