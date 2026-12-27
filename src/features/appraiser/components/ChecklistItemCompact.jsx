import { useTranslation } from 'react-i18next'

import {
  CHECKLIST_RATINGS,
  RATING_OPTION_GROUP_BY_ITEM,
} from '@/features/appraiser/utils/conditionChecklist'
import { cn } from '@/lib/utils'

/**
 * Compact, reusable checklist item component with segmented control for ratings.
 * Shows semantic-specific rating labels based on item type (cosmetic, functional, presence, warranty, verification).
 *
 * @param {{
 *   itemKey: string,
 *   current: { rating: string, note: string },
 *   onRatingChange: (rating: string) => void,
 *   onNoteChange: (note: string) => void,
 *   showNoteOnly?: boolean,
 * }} props
 */
export function ChecklistItemCompact({
  itemKey,
  current,
  onRatingChange,
  onNoteChange,
  showNoteOnly = false,
}) {
  const { t } = useTranslation()

  const ratingColors = {
    GOOD: 'text-success',
    FAIR: 'text-info',
    ISSUE: 'text-destructive',
    NA: 'text-muted-foreground',
  }

  const ratingBg = {
    GOOD: 'bg-success/10 border-success/30 hover:bg-success/15',
    FAIR: 'bg-info/10 border-info/30 hover:bg-info/15',
    ISSUE: 'bg-destructive/10 border-destructive/30 hover:bg-destructive/15',
    NA: 'bg-muted/10 border-muted/30 hover:bg-muted/15',
  }

  const itemLabel = t(`appraiser.checklist.items.${itemKey}`)
  const itemAriaLabel = `${itemLabel} · ${t('appraiser.checklist.ratingLabel')}`

  // Determine which semantic option group to use for this item
  const optionGroup = RATING_OPTION_GROUP_BY_ITEM[itemKey] || 'cosmetic'

  // Function to get the semantic label for a rating value
  const getRatingLabel = (ratingKey) => {
    return t(`appraiser.checklist.ratingOptions.${optionGroup}.${ratingKey}`)
  }

  if (showNoteOnly) {
    return (
      <div className="space-y-1.5">
        <label
          className="block text-xs font-medium text-muted-foreground"
          htmlFor={`detail-${itemKey}`}
        >
          {t(`appraiser.checklist.detailLabels.${itemKey}`)}
        </label>
        <textarea
          id={`detail-${itemKey}`}
          value={current.note || ''}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder={t(`appraiser.checklist.detailPlaceholders.${itemKey}`)}
          maxLength={500}
          rows={2}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>
    )
  }

  return (
    <div className="rounded-lg border border-border/60 bg-card/50 p-3 space-y-2 transition-colors hover:border-border/80 hover:bg-card">
      {/* Header: Label and Segmented Ratings */}
      <div className="flex flex-col gap-2">
        <label className="block text-sm font-medium text-foreground leading-tight">
          <span className="line-clamp-2">{itemLabel}</span>
        </label>

        {/* Segmented Control for Ratings */}
        <fieldset
          className="flex flex-wrap gap-1 rounded-md border border-border/50 bg-muted/30 p-0.5"
          aria-label={itemAriaLabel}
        >
          {CHECKLIST_RATINGS.map((ratingKey) => (
            <button
              key={ratingKey}
              type="button"
              onClick={() => onRatingChange(ratingKey)}
              aria-pressed={current.rating === ratingKey}
              className={cn(
                'px-2.5 py-1 rounded-sm text-xs font-semibold transition-all whitespace-nowrap',
                current.rating === ratingKey
                  ? cn(
                      'ring-1 ring-offset-0 shadow-sm',
                      ratingBg[ratingKey],
                      ratingColors[ratingKey],
                    )
                  : 'text-muted-foreground hover:text-foreground',
              )}
              title={getRatingLabel(ratingKey)}
            >
              {getRatingLabel(ratingKey)}
            </button>
          ))}
        </fieldset>
      </div>

      {/* Optional Note Field - Collapsible */}
      {current.rating === 'ISSUE' ? (
        <div className="mt-2">
          <input
            type="text"
            maxLength={200}
            value={current.note}
            onChange={(event) => onNoteChange(event.target.value)}
            placeholder={t('appraiser.checklist.issuePlaceholder')}
            aria-label={`${itemLabel} - ${t('appraiser.checklist.notePlaceholder')}`}
            className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
      ) : (
        current.note && (
          <div className="text-xs text-muted-foreground italic truncate">{current.note}</div>
        )
      )}
    </div>
  )
}
