import { useTranslation } from 'react-i18next'

import { useConfirm } from '@/components/confirmation/confirmContext'
import { Button } from '@/components/ui/button'
import { useRemoveStoreStaff } from '@/features/stores/hooks/useRemoveStoreStaff'

/** @param {{ userId: string, staffId: string, name: string }} props */
export function StoreStaffRemoveButton({ userId, staffId, name }) {
  const { t } = useTranslation()
  const { confirm } = useConfirm()
  const { mutateAsync, isPending } = useRemoveStoreStaff(userId)

  function confirmRemoval() {
    const target = name?.trim() || staffId
    void confirm({
      title: t('confirmation.removeStaff.title'),
      description: t('confirmation.removeStaff.description'),
      targetLabel: target,
      severity: 'danger',
      confirmText: t('confirmation.removeStaff.action'),
      requireTypedText: target,
      onConfirm: () => mutateAsync({ staffId }),
      getErrorMessage: (error) => {
        if (error?.code === 'STORE_BLOCKED') return t('stores.unavailableTitle')
        if (error?.status === 403) return t('feedback.forbiddenMessage')
        if (error?.code === 'STAFF_NOT_FOUND')
          return t('stores.staff.editPermissions.staffNotFound')
        return t('stores.staff.remove.submitError')
      },
    })
  }

  return (
    <div className="inline-flex items-center">
      <Button type="button" variant="destructive" disabled={isPending} onClick={confirmRemoval}>
        {t(isPending ? 'stores.staff.remove.pending' : 'stores.staff.remove.action')}
      </Button>
    </div>
  )
}
