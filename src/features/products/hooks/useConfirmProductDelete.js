import { useTranslation } from 'react-i18next'
import { useConfirm } from '@/components/confirmation/confirmContext'

export function useConfirmProductDelete() {
  const { t } = useTranslation()
  const { confirm } = useConfirm()
  return (productName, onConfirm) =>
    confirm({
      title: t('confirmation.deleteProduct.title'),
      description: t('confirmation.deleteProduct.description'),
      targetLabel: productName,
      severity: 'danger',
      confirmText: t('products.delete.action'),
      requireTypedText: t('confirmation.deleteProduct.typedText'),
      onConfirm,
      getErrorMessage: (error) =>
        t(error?.status === 403 ? 'feedback.forbiddenMessage' : 'products.delete.submitError'),
    })
}
