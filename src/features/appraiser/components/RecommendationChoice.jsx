import { Check } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

/**
 * RecommendationChoice component for Có/Không selection
 * @param {Object} props
 * @param {string} [props.className] - Additional CSS classes
 * @param {(value: boolean) => void} [props.onChange] - Callback when selection changes
 */
export function RecommendationChoice({ className, onChange }) {
  const [selected, setSelected] = useState(true)

  const handleSelect = (value) => {
    setSelected(value)
    if (onChange) {
      onChange(value)
    }
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <input type="hidden" name="recommend" value={selected ? 'on' : 'off'} />

      <div className="flex gap-3">
        {[
          { value: true, label: 'Có', description: 'Sẽ giới thiệu' },
          { value: false, label: 'Không', description: 'Không giới thiệu' },
        ].map(({ value, label, description }) => (
          <button
            key={String(value)}
            type="button"
            onClick={() => handleSelect(value)}
            aria-pressed={selected === value}
            className={cn(
              'flex flex-1 flex-col items-center gap-2 rounded-lg border-2 p-3 transition-all outline-none',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              selected === value
                ? 'border-primary bg-primary/5 text-primary'
                : 'border-border bg-background text-muted-foreground hover:border-primary/50 hover:bg-muted/50',
            )}
          >
            <div
              className={cn(
                'flex h-6 w-6 items-center justify-center rounded-full border-2 transition-all',
                selected === value
                  ? 'border-primary bg-primary'
                  : 'border-muted-foreground bg-transparent',
              )}
            >
              {selected === value && (
                <Check size={16} className="text-background" aria-hidden="true" />
              )}
            </div>
            <span className="text-sm font-medium">{label}</span>
            <span className="text-xs text-muted-foreground">{description}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
