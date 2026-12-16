import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router'

import { ForbiddenState } from '@/components/feedback/ForbiddenState'
import { useMyAppraiserStatus } from '@/features/appraiser/hooks/useAppraiserData'
import { useSession } from '@/features/auth/hooks/useSession'

export function RequireRole({ role = 'APPRAISER' }) {
  const { t } = useTranslation()
  const { profileQuery } = useSession()
  const hasRole = Boolean(profileQuery.data?.roles?.includes(role))
  const appraiserStatusQuery = useMyAppraiserStatus(
    role === 'APPRAISER' && !hasRole ? profileQuery.data?.id : undefined,
    role === 'APPRAISER' && !hasRole,
  )

  if (profileQuery.isPending) {
    return <p role="status">{t('feedback.loading')}</p>
  }

  if (!hasRole && !(role === 'APPRAISER' && appraiserStatusQuery.data?.status === 'ACTIVE')) {
    if (
      role === 'APPRAISER' &&
      !hasRole &&
      appraiserStatusQuery.isPending &&
      !appraiserStatusQuery.isError
    ) {
      return <p role="status">{t('feedback.loading')}</p>
    }
    return <ForbiddenState />
  }

  return <Outlet />
}
