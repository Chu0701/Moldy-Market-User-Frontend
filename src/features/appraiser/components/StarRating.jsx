import { Star } from 'lucide-react'
import { useState } from 'react'
import { cn } from '@/lib/utils'

const ratingDescriptions = {
  5: 'Xuất sắc',
  4: 'Tốt',
  3: 'Trung bình',
  2: 'Kém',
  1: 'Rất kém',
}

/**
 * StarRating component for interactive 5-star rating input
 * @param {Object} props
 * @param {string} props.name - Form field name
 * @param {number} [props.defaultValue=5] - Initial selected rating
 * @param {boolean} [props.required=false] - Whether field is required
 * @param {string} [props.className] - Additional CSS classes
 * @param {(value: number) => void} [props.onChange] - Callback when rating changes
 */
export function StarRating({
  name,
  defaultValue = 5,
  required = false,
  className,
  onChange,
}) {
  const [hoveredRating, setHoveredRating] = useState(null)
  const [selectedRating, setSelectedRating] = useState(defaultValue)

  const displayRating = hoveredRating ?? selectedRating
  const displayDescription = ratingDescriptions[displayRating]

  const handleStarClick = (value) => {
    setSelectedRating(value)
    if (onChange) {
      onChange(value)
    }
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <input type="hidden" name={name} value={selectedRating} required={required} />

      <div className="flex items-center gap-2">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => handleStarClick(value)}
            onMouseEnter={() => setHoveredRating(value)}
            onMouseLeave={() => setHoveredRating(null)}
            aria-label={`${value} sao: ${ratingDescriptions[value]}`}
            aria-pressed={selectedRating === value}
            className={cn(
              'transition-all duration-150 outline-none',
              'hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              displayRating >= value ? 'text-amber-400' : 'text-muted-foreground',
            )}
          >
            <Star
              size={28}
              strokeWidth={1.5}
              className={cn(
                'transition-all',
                displayRating >= value ? 'fill-amber-400' : 'fill-transparent',
              )}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">
          {displayRating}/5 · {displayDescription}
        </span>
      </div>
    </div>
  )
}
