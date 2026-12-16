import { useState } from 'react'

import { cn } from '@/lib/utils'
import { normalizeFileUrl } from '@/services/files/fileUrl'

const SIZE_CLASSES = {
  xs: 'size-6 text-[10px]',
  sm: 'size-7 text-xs',
  md: 'size-9 text-xs',
  lg: 'size-12 text-sm',
  xl: 'size-16 text-lg',
}

function getInitials(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return 'M'
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase()
}

/**
 * Circular user avatar with automatic initials fallback when the image URL is missing or broken.
 *
 * @param {{
 *   src?: string | null,
 *   name?: string | null,
 *   size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl',
 *   className?: string,
 *   decorative?: boolean,
 * }} props
 */
export function UserAvatar({ src, name, size = 'md', className, decorative = true }) {
  const [failedSrc, setFailedSrc] = useState('')
  const trimmedSrc = typeof src === 'string' ? normalizeFileUrl(src.trim()) : ''
  const canShowImage = Boolean(trimmedSrc) && failedSrc !== trimmedSrc
  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.md

  if (canShowImage) {
    return (
      <img
        src={trimmedSrc}
        alt={decorative ? '' : name || ''}
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(trimmedSrc)}
        className={cn(
          'shrink-0 rounded-full border border-border bg-surface-subtle object-cover',
          sizeClass,
          className,
        )}
      />
    )
  }

  return (
    <span
      aria-hidden={decorative ? 'true' : undefined}
      aria-label={decorative ? undefined : name || undefined}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground select-none',
        sizeClass,
        className,
      )}
    >
      {getInitials(name)}
    </span>
  )
}
