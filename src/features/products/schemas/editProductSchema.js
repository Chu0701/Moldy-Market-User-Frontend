import { z } from 'zod'

import { createProductSchema } from './createProductSchema'

export const editProductSchema = createProductSchema
  .omit({ categoryId: true, requestAppraisal: true })
  .extend({
    description: z.string().trim().max(2000, 'products.create.descriptionTooLong'),
    version: z.number().int().nonnegative(),
  })

export function getEditProductDefaults(product) {
  return {
    title: product.title,
    catalogVariantKey: product.catalogVariantKey ?? '',
    description: product.description ?? '',
    price: String(product.price),
    condition: product.condition,
    allowOffer: product.allowOffer ?? true,
    version: product.version,
  }
}
