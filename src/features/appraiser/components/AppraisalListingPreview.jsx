import { useTranslation } from 'react-i18next'

import { EvidenceGallery } from '@/features/appraiser/components/EvidenceGallery'
import { formatVnd } from '@/features/appraiser/utils/formatters'

const conditionKeys = {
  NEW: 'products.conditions.new',
  LIKE_NEW: 'products.conditions.likeNew',
  USED: 'products.conditions.used',
  DAMAGED: 'products.conditions.damaged',
}

/**
 * Displays labeled product information and clickable image gallery for appraisers & sellers.
 * @param {{
 *   listing: {
 *     title?: string,
 *     description?: string,
 *     condition?: string,
 *     categoryName?: string | null,
 *     referencePrice?: number | string | null,
 *     images?: string[],
 *     media?: Array<object>,
 *   },
 *   expectedPrice?: number | string | null,
 *   showTitle?: boolean,
 *   compact?: boolean,
 *   children?: React.ReactNode,
 * }} props
 */
export function AppraisalListingPreview({
  listing,
  expectedPrice,
  showTitle = true,
  compact = false,
  children,
}) {
  const { t, i18n } = useTranslation()
  const imageMedia = listing?.media?.filter((item) => item?.mediaType === 'IMAGE') ?? []
  const legacyImages = imageMedia.length > 0 ? [] : (listing?.images ?? [])

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-5">
      <div className="space-y-1">
        <h2 className="text-xs font-semibold text-muted-foreground">
          {t('appraiser.requestDetail.listingPreview')}
        </h2>
        {showTitle && listing?.title && (
          <p className="text-lg font-semibold break-words text-foreground">{listing.title}</p>
        )}
      </div>

      <dl
        className={`grid gap-3 text-sm ${compact ? 'grid-cols-1' : 'sm:grid-cols-2 lg:grid-cols-3'}`}
      >
        {listing?.condition && (
          <div className="rounded-lg border border-border bg-surface-subtle px-3 py-2.5">
            <dt className="text-xs text-muted-foreground">
              {t('appraiser.listingFields.declaredCondition')}
            </dt>
            <dd className="mt-1 font-medium text-foreground">
              {t(conditionKeys[listing.condition] ?? 'products.conditions.unknown')}
            </dd>
          </div>
        )}
        {listing?.categoryName && (
          <div className="rounded-lg border border-border bg-surface-subtle px-3 py-2.5">
            <dt className="text-xs text-muted-foreground">
              {t('appraiser.listingFields.category')}
            </dt>
            <dd className="mt-1 font-medium text-foreground">{listing.categoryName}</dd>
          </div>
        )}
        {expectedPrice != null && (
          <div className="rounded-lg border border-border bg-surface-subtle px-3 py-2.5">
            <dt className="text-xs text-muted-foreground">
              {t('appraiser.listingFields.sellerExpectedPrice')}
            </dt>
            <dd className="mt-1 font-semibold text-foreground tabular-nums">
              {formatVnd(expectedPrice, i18n.language)}
            </dd>
          </div>
        )}
        {!compact && (
          <div className="rounded-lg border border-border bg-surface-subtle px-3 py-2.5">
            <dt className="text-xs text-muted-foreground">
              {t('appraiser.listingFields.referencePrice')}
            </dt>
            <dd className="mt-1 font-medium text-foreground tabular-nums">
              {listing?.referencePrice != null
                ? formatVnd(listing.referencePrice, i18n.language)
                : t('appraiser.listingFields.noReferencePrice')}
            </dd>
          </div>
        )}
      </dl>

      {listing?.description && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">
            {t('appraiser.listingFields.sellerDescription')}
          </p>
          <p className="text-sm leading-6 break-words whitespace-pre-wrap text-foreground">
            {listing.description}
          </p>
        </div>
      )}

      {(imageMedia.length > 0 || legacyImages.length > 0) && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">
            {t('appraiser.listingFields.sellerPhotos')}
          </p>
          <EvidenceGallery media={imageMedia} imageUrls={legacyImages} />
        </div>
      )}

      {children}
    </section>
  )
}
