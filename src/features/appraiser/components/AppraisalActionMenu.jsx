import { MoreHorizontal } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/**
 * Accessible secondary action menu (`...`) to keep destructive actions separated from primary CTAs.
 * @param {{
 *   items: Array<{ label: string, onSelect: () => void, destructive?: boolean, disabled?: boolean }>,
 *   label?: string,
 * }} props
 */
export function AppraisalActionMenu({ items, label }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const containerRef = useRef(null)
  const visibleItems = (items ?? []).filter(Boolean)

  useEffect(() => {
    if (!open) return undefined
    function handleOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    function handleEscape(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    window.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      window.removeEventListener('keydown', handleEscape)
    }
  }, [open])

  if (visibleItems.length === 0) return null

  return (
    <div ref={containerRef} className="appraisal-action-menu">
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={label || t('appraiser.actionsMenuLabel')}
        className="min-h-10 px-2.5"
        onClick={() => setOpen((current) => !current)}
      >
        <MoreHorizontal aria-hidden="true" className="size-4" />
      </Button>
      {open && (
        <div id={menuId} role="menu" className="appraisal-action-popover">
          {visibleItems.map((item) => (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                setOpen(false)
                item.onSelect()
              }}
              className={cn(
                'flex w-full items-center rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-muted disabled:opacity-50',
                item.destructive ? 'text-destructive' : 'text-foreground',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
