import { Check, Search, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

function normalizeSearch(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim()
}

function collectDescendants(nodes = []) {
  return nodes.flatMap((node) => [node, ...collectDescendants(node.children ?? [])])
}

/**
 * Multi-select category chip picker grouped by parent category with accent-insensitive search.
 *
 * @param {{
 *   categoriesTree?: Array<{ id: string, name: string, children?: Array<any> }>,
 *   selectedIds?: string[],
 *   maxSelections?: number,
 *   onChange: (nextIds: string[]) => void,
 *   disabled?: boolean,
 *   invalid?: boolean,
 *   errorMessage?: string,
 * }} props
 */
export function CategoryChipPicker({
  categoriesTree = [],
  selectedIds = [],
  maxSelections = 10,
  onChange,
  disabled = false,
  invalid = false,
  errorMessage,
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')

  const allCategoriesById = useMemo(() => {
    const map = new Map()
    for (const item of collectDescendants(categoriesTree)) {
      map.set(item.id, item)
    }
    return map
  }, [categoriesTree])

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])
  const selectedItems = useMemo(
    () => selectedIds.map((id) => allCategoriesById.get(id)).filter(Boolean),
    [allCategoriesById, selectedIds],
  )

  const groups = useMemo(() => {
    const normalizedQuery = normalizeSearch(query)
    const parentGroups = []
    const standaloneItems = []

    for (const root of categoriesTree) {
      const descendants = collectDescendants(root.children ?? [])
      if (descendants.length > 0) {
        const groupItems = [root, ...descendants]
        const matchesGroupTitle =
          !normalizedQuery || normalizeSearch(root.name).includes(normalizedQuery)
        const visibleItems = matchesGroupTitle
          ? groupItems
          : groupItems.filter((item) => normalizeSearch(item.name).includes(normalizedQuery))

        if (visibleItems.length > 0) {
          parentGroups.push({
            id: root.id,
            title: root.name,
            items: visibleItems,
          })
        }
      } else if (!normalizedQuery || normalizeSearch(root.name).includes(normalizedQuery)) {
        standaloneItems.push(root)
      }
    }

    if (standaloneItems.length > 0) {
      parentGroups.push({
        id: '__standalone__',
        title: parentGroups.length > 0 ? t('appraiser.profile.otherCategoriesGroup') : '',
        items: standaloneItems,
      })
    }

    return parentGroups
  }, [categoriesTree, query, t])

  const isAtLimit = selectedIds.length >= maxSelections

  function toggleCategory(categoryId) {
    if (disabled) return
    if (selectedSet.has(categoryId)) {
      onChange(selectedIds.filter((id) => id !== categoryId))
      return
    }
    if (selectedIds.length >= maxSelections) return
    onChange([...selectedIds, categoryId])
  }

  return (
    <div
      className={cn(
        'appraiser-chip-picker',
        invalid && 'border-destructive ring-2 ring-destructive/15',
      )}
      data-invalid={invalid ? 'true' : undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="relative min-w-0 flex-1">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <input
            type="search"
            value={query}
            disabled={disabled}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('appraiser.profile.categoriesSearchPlaceholder')}
            aria-label={t('appraiser.profile.categoriesSearchPlaceholder')}
            className="min-h-10 w-full rounded-lg border border-input bg-background pr-8 pl-9 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-foreground/60 focus-visible:ring-2 focus-visible:ring-ring"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label={t('appraiser.profile.clearSearch')}
              className="absolute top-1/2 right-2 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X aria-hidden="true" className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <span
            className={cn(
              'inline-flex min-h-7 items-center rounded-full border px-2.5 text-xs font-medium tabular-nums',
              selectedIds.length > 0
                ? 'border-foreground/20 bg-secondary text-foreground'
                : 'border-border bg-surface-subtle text-muted-foreground',
            )}
          >
            {t('appraiser.profile.categoriesSelectedCount', {
              count: selectedIds.length,
              max: maxSelections,
            })}
          </span>
          {selectedIds.length > 0 && !disabled && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-xs font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              {t('appraiser.profile.clearSelection')}
            </button>
          )}
        </div>
      </div>

      {selectedItems.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-surface-subtle p-2.5">
          {selectedItems.map((item) => (
            <span
              key={item.id}
              className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
            >
              <span>{item.name}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => toggleCategory(item.id)}
                  aria-label={t('appraiser.profile.removeCategory', { name: item.name })}
                  className="inline-flex size-4 items-center justify-center rounded-full transition-colors hover:bg-primary-foreground/20"
                >
                  <X aria-hidden="true" className="size-3" />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {groups.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted-foreground">
          {t('appraiser.profile.categoriesNoMatch', { query })}
        </p>
      ) : (
        <div className="max-h-72 space-y-4 overflow-y-auto pr-1">
          {groups.map((group) => (
            <div key={group.id} className="space-y-2">
              {group.title && (
                <p className="text-xs font-semibold text-muted-foreground">{group.title}</p>
              )}
              <div className="flex flex-wrap gap-2">
                {group.items.map((category) => {
                  const isSelected = selectedSet.has(category.id)
                  const isChipDisabled = disabled || (!isSelected && isAtLimit)
                  return (
                    <button
                      key={category.id}
                      type="button"
                      aria-pressed={isSelected}
                      disabled={isChipDisabled}
                      onClick={() => toggleCategory(category.id)}
                      className={cn(
                        'appraiser-category-chip',
                        isSelected && 'appraiser-category-chip-selected',
                      )}
                    >
                      {isSelected && <Check aria-hidden="true" className="size-3.5 shrink-0" />}
                      <span>{category.name}</span>
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {isAtLimit && (
        <p className="text-xs text-muted-foreground">
          {t('appraiser.profile.categoriesLimitReached', { max: maxSelections })}
        </p>
      )}

      {errorMessage && (
        <p
          id="appraiser-categories-error"
          role="alert"
          className="text-xs font-medium text-destructive"
        >
          {errorMessage}
        </p>
      )}
    </div>
  )
}
