import { useState } from 'react'
import { Image as ImageIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'
import { normalizeFileUrl } from '@/services/files/fileUrl'

/** @param {{ src?: string, alt: string, className?: string, compact?: boolean, eager?: boolean, onClick?: () => void }} props */
export function ImageWithFallback({
  src,
  alt,
  className,
  compact = false,
  eager = false,
  onError,
  onClick,
}) {
  const { t } = useTranslation()
  const [failedSrc, setFailedSrc] = useState(null)
  const resolvedSrc = normalizeFileUrl(src)

  const showImage = Boolean(resolvedSrc) && resolvedSrc !== failedSrc

  return (
    <div
      className={cn('aspect-square w-full overflow-hidden bg-surface-subtle', className)}
      onClick={onClick}
    >
      {showImage ? (
        <img
          src={resolvedSrc}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          className="size-full object-cover"
          onError={(event) => {
            setFailedSrc(resolvedSrc)
            onError?.(event)
          }}
        />
      ) : (
        <div
          role="img"
          aria-label={alt || t('products.noImage')}
          className="flex size-full flex-col items-center justify-center bg-surface-subtle text-muted-foreground"
        >
          <span
            aria-hidden="true"
            className={cn(
              'inline-flex items-center justify-center rounded-xl border border-border/70 bg-background shadow-2xs',
              compact ? 'p-1.5' : 'px-2.5 py-2',
            )}
          >
            <ImageIcon
              aria-hidden="true"
              strokeWidth={1.5}
              className={compact ? 'size-4 opacity-55' : 'size-6 opacity-55'}
            />
          </span>
          <span
            className={
              compact
                ? 'sr-only'
                : 'mt-2 px-3 text-center text-[11px] font-medium text-muted-foreground/80'
            }
          >
            {t('products.noImage')}
          </span>
        </div>
      )}
    </div>
  )
}
