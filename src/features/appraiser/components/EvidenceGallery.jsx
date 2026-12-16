import { ChevronLeft, ChevronRight, ExternalLink, FileText, X, ZoomIn } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { toSafeHttpUrl } from '@/features/appraiser/utils/appraisalLifecycle'

/**
 * Render uploaded media + legacy image/document URLs with safe http(s) checks and Lightbox viewer.
 * @param {{
 *   media?: Array<{ id?: string, fileId?: string, mediaType?: string, contentType?: string, fileName?: string, originalFilename?: string, viewUrl?: string }>,
 *   imageUrls?: string[],
 *   documentUrls?: string[],
 *   captions?: string[],
 *   emptyText?: string,
 * }} props
 */
export function EvidenceGallery({
  media = [],
  imageUrls = [],
  documentUrls = [],
  captions = [],
  emptyText,
}) {
  const { t } = useTranslation()
  const [lightboxIndex, setLightboxIndex] = useState(null)

  const mediaImages = []
  const mediaDocs = []

  if (Array.isArray(media)) {
    media.forEach((item, index) => {
      const safeUrl = toSafeHttpUrl(item?.viewUrl)
      if (!safeUrl) return
      const name = item?.fileName || item?.originalFilename || t('sellerAppraisals.media')
      const isDocument = item?.mediaType === 'DOCUMENT' || item?.contentType === 'application/pdf'
      if (isDocument) {
        mediaDocs.push({ key: item?.id || item?.fileId || `doc-${index}`, url: safeUrl, name })
      } else {
        mediaImages.push({
          key: item?.id || item?.fileId || `media-${index}`,
          url: safeUrl,
          name,
          caption: captions[index] || '',
        })
      }
    })
  }

  const legacyImages = Array.isArray(imageUrls)
    ? imageUrls
        .map((raw, index) => {
          const safeUrl = toSafeHttpUrl(raw)
          if (!safeUrl) return null
          return {
            key: `img-${index}-${safeUrl}`,
            url: safeUrl,
            name: t('appraiser.evidence.photoNumber', { number: mediaImages.length + index + 1 }),
            caption: captions[mediaImages.length + index] || '',
          }
        })
        .filter(Boolean)
    : []

  const legacyDocs = Array.isArray(documentUrls)
    ? documentUrls
        .map((raw, index) => {
          const safeUrl = toSafeHttpUrl(raw)
          if (!safeUrl) return null
          return {
            key: `doc-url-${index}-${safeUrl}`,
            url: safeUrl,
            name: t('appraiser.evidence.documentNumber', { number: mediaDocs.length + index + 1 }),
          }
        })
        .filter(Boolean)
    : []

  const allImages = [...mediaImages, ...legacyImages]
  const allDocs = [...mediaDocs, ...legacyDocs]

  useEffect(() => {
    if (lightboxIndex == null) return undefined
    function onKeyDown(event) {
      if (event.key === 'Escape') setLightboxIndex(null)
      if (event.key === 'ArrowRight') {
        setLightboxIndex((current) => (current == null ? null : (current + 1) % allImages.length))
      }
      if (event.key === 'ArrowLeft') {
        setLightboxIndex((current) =>
          current == null ? null : (current - 1 + allImages.length) % allImages.length,
        )
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [lightboxIndex, allImages.length])

  if (allImages.length === 0 && allDocs.length === 0) {
    return emptyText ? <p className="text-sm text-muted-foreground">{emptyText}</p> : null
  }

  const activeImage = lightboxIndex != null ? allImages[lightboxIndex] : null

  return (
    <div className="space-y-3">
      {allImages.length > 0 && (
        <ul className="appraisal-evidence-grid">
          {allImages.map((item, index) => (
            <li key={item.key} className="appraisal-evidence-card">
              <button
                type="button"
                onClick={() => setLightboxIndex(index)}
                className="appraisal-evidence-thumb group relative cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                aria-label={t('appraiser.evidence.zoomLabel', {
                  label: item.caption || item.name,
                })}
              >
                <img src={item.url} alt={item.caption || item.name} loading="lazy" />
                <span className="pointer-events-none absolute right-2 bottom-2 inline-flex size-7 items-center justify-center rounded-full bg-background/90 text-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100">
                  <ZoomIn aria-hidden="true" className="size-3.5" />
                </span>
              </button>
              <div className="flex items-center justify-between gap-2 px-2.5 py-2 text-xs">
                <span className="truncate font-medium text-foreground">
                  {item.caption || item.name}
                </span>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-muted-foreground hover:text-foreground"
                  aria-label={t('appraiser.evidence.openOriginal')}
                >
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                </a>
              </div>
            </li>
          ))}
        </ul>
      )}

      {allDocs.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {allDocs.map((doc) => (
            <li key={doc.key}>
              <a
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 rounded-lg border border-border bg-surface-subtle px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
              >
                <FileText aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1 truncate">{doc.name}</span>
                <ExternalLink
                  aria-hidden="true"
                  className="size-3.5 shrink-0 text-muted-foreground"
                />
              </a>
            </li>
          ))}
        </ul>
      )}

      {activeImage && (
        <div
          className="appraisal-lightbox-overlay"
          role="dialog"
          aria-modal="true"
          aria-label={activeImage.caption || activeImage.name}
          onClick={() => setLightboxIndex(null)}
        >
          <div className="appraisal-lightbox-panel" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {activeImage.caption || activeImage.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {lightboxIndex + 1} / {allImages.length}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button asChild variant="outline" size="sm">
                  <a href={activeImage.url} target="_blank" rel="noopener noreferrer">
                    <ExternalLink aria-hidden="true" className="size-3.5" />
                    <span>{t('appraiser.evidence.openOriginal')}</span>
                  </a>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={t('actions.close')}
                  onClick={() => setLightboxIndex(null)}
                >
                  <X aria-hidden="true" className="size-4" />
                </Button>
              </div>
            </div>
            <div className="relative flex max-h-[75vh] items-center justify-center bg-muted/40 p-4">
              {allImages.length > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="absolute left-3 z-10 size-9 rounded-full p-0"
                  aria-label={t('appraiser.pagination.previous')}
                  onClick={() =>
                    setLightboxIndex(
                      (current) => (current - 1 + allImages.length) % allImages.length,
                    )
                  }
                >
                  <ChevronLeft aria-hidden="true" className="size-4" />
                </Button>
              )}
              <img
                src={activeImage.url}
                alt={activeImage.caption || activeImage.name}
                className="max-h-[68vh] w-auto max-w-full rounded-lg object-contain"
              />
              {allImages.length > 1 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="absolute right-3 z-10 size-9 rounded-full p-0"
                  aria-label={t('appraiser.pagination.next')}
                  onClick={() => setLightboxIndex((current) => (current + 1) % allImages.length)}
                >
                  <ChevronRight aria-hidden="true" className="size-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
