import { apiClient } from '@/services/api/client'
import { unwrap } from '@/services/api/unwrap'

export async function getCatalogVariants({ categoryId, signal }) {
  const response = await apiClient.get('/api/v1/catalog/variants', {
    params: { categoryId },
    signal,
  })
  return unwrap(response)
}

export async function getCatalogPriceReferences({ variantKey, signal }) {
  const response = await apiClient.get(
    `/api/v1/catalog/variants/${encodeURIComponent(variantKey)}/price-references`,
    { signal },
  )
  return unwrap(response)
}
