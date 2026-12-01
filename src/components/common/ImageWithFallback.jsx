import { useState } from 'react'
import { Image as ImageIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'
import { normalizeFileUrl } from '@/services/files/fileUrl'

/** @param {{ src?: string, alt: string, className?: string, compact?: boolean }} props */
export function ImageWithFallback({ src, alt, className, compact = false, onError }) {
  const { t } = useTranslation()
  const [failedSrc, setFailedSrc] = useState(null)
  const resolvedSrc = normalizeFileUrl(src)

  const showImage = Boolean(resolvedSrc) && resolvedSrc !== failedSrc

  return (
    <div className={cn('aspect-square w-full overflow-hidden bg-muted', className)}>
      {showImage ? (
        <img
          src={resolvedSrc}
          alt={alt}
          loading="lazy"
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
          className="flex size-full items-center justify-center bg-muted/70 text-muted-foreground"
        >
          <ImageIcon
            aria-hidden="true"
            strokeWidth={1.5}
            className={compact ? 'size-5 opacity-45' : 'size-9 opacity-35'}
          />
          <span className="sr-only">{t('products.noImage')}</span>
        </div>
      )}
    </div>
  )
}
