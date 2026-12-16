import { AlertCircle, CheckCircle2, Info, MinusCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import {
  CHECKLIST_GROUPS,
  parseStructuredAssessment,
} from '@/features/appraiser/utils/conditionChecklist'
import { cn } from '@/lib/utils'

const ratingStyles = {
  GOOD: { icon: CheckCircle2, cls: 'text-success' },
  FAIR: { icon: Info, cls: 'text-info' },
  ISSUE: { icon: AlertCircle, cls: 'text-destructive' },
  NA: { icon: MinusCircle, cls: 'text-muted-foreground' },
}

/**
 * Renders structured checklist + pricing rationales or legacy plain-text conditionAssessment.
 * @param {{ conditionAssessment?: string | null }} props
 */
export function StructuredAssessmentView({ conditionAssessment }) {
  const { t } = useTranslation()
  const parsed = parseStructuredAssessment(conditionAssessment)

  if (!parsed.isStructured) {
    return (
      <div className="space-y-1.5">
        <h3 className="text-sm font-semibold text-foreground">
          {t('appraiser.assignmentDetail.conditionAssessment')}
        </h3>
        <p className="text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
          {parsed.raw || '—'}
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-foreground">
          {t('appraiser.assignmentDetail.conditionAssessment')}
        </h3>
        <div className="mt-2 space-y-4">
          {CHECKLIST_GROUPS.map((group) => (
            <section key={group.key} className="space-y-2">
              <h4 className="text-xs font-semibold text-muted-foreground">
                {t(`appraiser.checklistGroups.${group.key}`)}
              </h4>
              <div className="appraisal-checklist-grid">
                {group.items.map((key) => {
                  const entry = parsed.checklist[key] ?? { rating: 'GOOD', note: '' }
                  const meta = ratingStyles[entry.rating] ?? ratingStyles.GOOD
                  const Icon = meta.icon
                  return (
                    <div key={key} className="appraisal-checklist-item">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-muted-foreground">
                          {t(`appraiser.checklist.items.${key}`)}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 text-xs font-semibold',
                            meta.cls,
                          )}
                        >
                          <Icon aria-hidden="true" className="size-3.5" />
                          {t(`appraiser.checklist.ratings.${entry.rating}`)}
                        </span>
                      </div>
                      {entry.note && (
                        <p className="mt-1.5 text-xs leading-5 break-words text-foreground">
                          {entry.note}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          ))}
        </div>
      </div>

      {parsed.rationales.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground">
            {t('appraiser.checklist.rationalesTitle')}
          </h4>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {parsed.rationales.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-border bg-surface-subtle px-2.5 py-1 text-xs font-medium text-foreground"
              >
                {t(`appraiser.checklist.rationales.${tag}`)}
              </span>
            ))}
          </div>
        </div>
      )}

      {parsed.extraNotes && (
        <div>
          <h4 className="text-xs font-semibold text-muted-foreground">
            {t('appraiser.checklist.extraNotesLabel')}
          </h4>
          <p className="mt-1 text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
            {parsed.extraNotes}
          </p>
        </div>
      )}
    </div>
  )
}
