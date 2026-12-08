import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import {
  getProductVisibilityErrorKey,
  useProductVisibility,
} from '@/features/products/hooks/useProductVisibility'

export function ProductVisibilityButton({ productId, status }) {
  const { t } = useTranslation()
  const nextStatus = status === 'ACTIVE' ? 'HIDDEN' : 'ACTIVE'
  const { mutate, isPending, error } = useProductVisibility()

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={isPending}
        onClick={() => mutate({ productId, from: status, nextStatus })}
      >
        {t(
          isPending
            ? 'products.visibility.saving'
            : nextStatus === 'HIDDEN'
              ? 'products.visibility.hide'
              : 'products.visibility.show',
        )}
      </Button>
      {error && (
        <p className="product-create-error" role="alert">
          {t(getProductVisibilityErrorKey(error))}
        </p>
      )}
    </div>
  )
}
