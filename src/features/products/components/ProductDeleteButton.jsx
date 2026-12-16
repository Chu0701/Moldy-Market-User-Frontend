import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'

import { Button } from '@/components/ui/button'
import { useConfirmProductDelete } from '@/features/products/hooks/useConfirmProductDelete'
import { productKeys } from '@/features/products/hooks/useProductSearch'
import { deleteProduct } from '@/services/products/productService'

export function ProductDeleteButton({ productId, productName }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const confirmDelete = useConfirmProductDelete()

  const { mutateAsync, isPending } = useMutation({
    mutationFn: () => deleteProduct({ productId }),
    onSuccess: async () => {
      const detailKey = productKeys.detail(productId)
      await queryClient.cancelQueries({ queryKey: detailKey, exact: true })

      queryClient.setQueryData(detailKey, (product) =>
        product ? { ...product, status: 'DELETED' } : undefined,
      )
      void queryClient.invalidateQueries({ queryKey: ['products', 'search'] })
      void queryClient.invalidateQueries({ queryKey: ['products', 'store-mine'] })
      void queryClient.invalidateQueries({ queryKey: ['products', 'mine'] })
      await navigate('/products', { replace: true })
    },
  })

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="destructive"
        disabled={isPending}
        onClick={() => void confirmDelete(productName, () => mutateAsync())}
      >
        {t(isPending ? 'products.delete.pending' : 'products.delete.action')}
      </Button>
    </div>
  )
}
