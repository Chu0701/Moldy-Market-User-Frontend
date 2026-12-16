import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { ProductPrice } from '@/components/common/ProductPrice'
import { getCatalogPriceReferences } from '@/services/catalog/catalogService'

export function CatalogPriceReference({ variantKey }) {
  const { t, i18n } = useTranslation()
  const query = useQuery({
    queryKey: ['catalog', 'priceReferences', variantKey],
    queryFn: ({ signal }) => getCatalogPriceReferences({ variantKey, signal }),
    enabled: Boolean(variantKey),
    retry: false,
    staleTime: 5 * 60_000,
  })
  const reference = query.data?.find(
    (item) =>
      item.source === 'CHOTOT' && item.kind === 'MARKETPLACE_ASK' && item.condition === 'USED',
  )
  if (!reference) return null

  const date = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: 'medium',
    timeZone: 'Asia/Ho_Chi_Minh',
  })

  return (
    <details className="space-y-2 rounded-lg border border-border bg-surface-subtle p-3 text-sm">
      <summary className="cursor-pointer rounded-sm focus-visible:ring-2 focus-visible:ring-ring">
        <span className="inline-flex flex-wrap items-baseline gap-x-2">
          <span>{t('products.catalog.usedAskPrice')}</span>
          <ProductPrice value={reference.medianPriceVnd} className="font-semibold" />
          <span className="text-xs text-muted-foreground">
            {t('products.catalog.sampleCount', { count: reference.sampleCount })}
          </span>
        </span>
      </summary>
      <p className="text-xs text-muted-foreground">
        {t('products.catalog.observedAt', {
          date: date.format(new Date(reference.observedAt)),
        })}
      </p>
      <ul className="grid gap-1">
        {reference.samples.map((sample, index) => (
          <li key={sample.url}>
            <a
              href={sample.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex flex-wrap gap-x-2 rounded-sm py-1 text-info underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
            >
              {t('products.catalog.sourceListing', { number: index + 1 })}
              <ProductPrice value={sample.priceVnd} />
            </a>
          </li>
        ))}
      </ul>
    </details>
  )
}
