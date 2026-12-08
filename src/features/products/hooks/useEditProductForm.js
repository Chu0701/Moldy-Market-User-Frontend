import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import {
  editProductSchema,
  getEditProductDefaults,
} from '@/features/products/schemas/editProductSchema'
import { updateProduct } from '@/services/products/productService'

export function useEditProductForm({ product, refetch, onSaved, imageFileIds }) {
  const [hasConflict, setHasConflict] = useState(false)
  const form = useForm({
    resolver: zodResolver(editProductSchema),
    defaultValues: getEditProductDefaults(product),
  })
  const { handleSubmit, reset, setError } = form
  const { dirtyFields } = form.formState

  const submit = handleSubmit(async ({ catalogVariantKey, ...values }) => {
    if (hasConflict) return

    try {
      await updateProduct({
        ...values,
        productId: product.id,
        ...(dirtyFields.catalogVariantKey ? { catalogVariantKey } : {}),
        ...(imageFileIds ? { imageFileIds } : {}),
      })
    } catch (error) {
      if (error?.status === 409 && error.code === 'CONCURRENT_MODIFICATION') {
        setHasConflict(true)
        return
      }

      let message = 'products.edit.submitError'
      if (error?.code === 'PRODUCT_CATALOG_VARIANT_INVALID') {
        message = 'products.catalog.invalidVariant'
      } else if (error?.status === 403) {
        message = 'feedback.forbiddenMessage'
      }
      setError('root.server', { message })
      return
    }

    await onSaved()
  })

  async function reload() {
    const result = await refetch({ cancelRefetch: false })
    const latest = result.data

    if (!result.isSuccess || !Number.isSafeInteger(latest?.version) || latest.version < 0) {
      setError('root.server', { message: 'products.edit.reloadError' })
      return
    }

    reset(getEditProductDefaults(latest))
    setHasConflict(false)
  }

  return { form, submit, reload, hasConflict }
}
