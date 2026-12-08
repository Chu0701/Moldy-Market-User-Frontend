import { useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { getCatalogVariants } from '@/services/catalog/catalogService'

export function CatalogVariantPicker({ categoryId, value, onChange, disabled }) {
  const id = useId()
  const { t } = useTranslation()
  const [draftBrand, setDraftBrand] = useState(null)
  const [draftModel, setDraftModel] = useState(null)
  const query = useQuery({
    queryKey: ['catalog', 'variants', categoryId],
    queryFn: ({ signal }) => getCatalogVariants({ categoryId, signal }),
    enabled: Boolean(categoryId),
    retry: false,
    staleTime: 5 * 60_000,
  })
  const variants = query.data ?? []
  const selection = variants.find((item) => item.key === value)
  const brand = selection?.brand ?? draftBrand ?? ''
  const model = selection?.model ?? draftModel ?? ''
  const brands = [...new Set(variants.map((item) => item.brand))]
  const models = [
    ...new Set(variants.filter((item) => item.brand === brand).map((item) => item.model)),
  ]
  const versions = variants.filter((item) => item.brand === brand && item.model === model)

  if (variants.length === 0) {
    if (!value) return null
    return (
      <div className="product-create-field">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChange(null)}
          className="justify-self-start rounded text-sm underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
        >
          {t('products.catalog.clear')}
        </button>
      </div>
    )
  }

  return (
    <fieldset
      disabled={disabled}
      className="grid min-w-0 gap-3 rounded-lg border border-border px-3 pb-3"
    >
      <legend className="px-1 text-sm font-medium">{t('products.catalog.variant')}</legend>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="product-create-field">
          <label htmlFor={`${id}-brand`}>{t('products.catalog.brand')}</label>
          <select
            id={`${id}-brand`}
            value={brand}
            onChange={(event) => {
              setDraftBrand(event.target.value)
              setDraftModel('')
              onChange(null)
            }}
          >
            <option value="">{t('products.catalog.manual')}</option>
            {brands.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="product-create-field">
          <label htmlFor={`${id}-model`}>{t('products.catalog.model')}</label>
          <select
            id={`${id}-model`}
            disabled={!brand}
            value={model}
            onChange={(event) => {
              setDraftBrand(brand)
              setDraftModel(event.target.value)
              onChange(null)
            }}
          >
            <option value="">{t('products.catalog.selectModel')}</option>
            {models.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div className="product-create-field">
          <label htmlFor={`${id}-storage`}>{t('products.catalog.storage')}</label>
          <select
            id={`${id}-storage`}
            disabled={!model}
            value={selection?.key ?? ''}
            onChange={(event) => {
              setDraftBrand(brand)
              setDraftModel(model)
              onChange(versions.find((item) => item.key === event.target.value) ?? null)
            }}
          >
            <option value="">{t('products.catalog.selectStorage')}</option>
            {versions.map((item) => (
              <option key={item.key} value={item.key}>
                {item.storage}
              </option>
            ))}
          </select>
        </div>
      </div>
    </fieldset>
  )
}
