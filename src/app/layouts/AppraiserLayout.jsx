import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ClipboardCheck,
  ClipboardList,
  House,
  Lock,
  UserRound,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet } from 'react-router'

import { UserAvatar } from '@/components/common/UserAvatar'
import { appraiserKeys } from '@/features/appraiser/appraiserKeys'
import { AppraiserStatusBadge } from '@/features/appraiser/components/AppraiserStatusBadge'
import { useMyAppraiserStatus } from '@/features/appraiser/hooks/useAppraiserData'
import { useSession } from '@/features/auth/hooks/useSession'
import { cn } from '@/lib/utils'

const workspaceNavigation = [
  { to: '/appraiser', label: 'appraiser.nav.overview', icon: House, end: true, requiresRole: true },
  {
    to: '/appraiser/requests',
    label: 'appraiser.nav.requests',
    icon: ClipboardList,
    requiresRole: true,
  },
  {
    to: '/appraiser/opportunities',
    label: 'appraiser.nav.opportunities',
    icon: BriefcaseBusiness,
    requiresRole: true,
  },
  {
    to: '/appraiser/assignments',
    label: 'appraiser.nav.assignments',
    icon: ClipboardCheck,
    requiresRole: true,
  },
  {
    to: '/appraiser/commissions',
    label: 'appraiser.nav.commissions',
    icon: ChartNoAxesCombined,
    requiresRole: true,
  },
  {
    to: '/appraiser/profile',
    label: 'appraiser.nav.profile',
    icon: UserRound,
    requiresRole: false,
  },
]

export function AppraiserLayout() {
  const { t } = useTranslation()
  const { profileQuery } = useSession()
  const profile = profileQuery.data
  const userId = profile?.id
  const isAppraiser = Boolean(profile?.roles?.includes('APPRAISER'))
  const statusQuery = useMyAppraiserStatus(userId, !isAppraiser)

  // Passively observe appraiser profile/status already cached by child routes (zero extra requests).
  const cachedProfileQuery = useQuery({
    queryKey: appraiserKeys.profile(userId),
    queryFn: () => null,
    enabled: false,
  })
  const appraiserProfile = cachedProfileQuery.data
  const hasNoProfile =
    cachedProfileQuery.error?.code === 'APPRAISER_PROFILE_NOT_FOUND' &&
    cachedProfileQuery.error?.status === 404
  const resolvedStatus =
    statusQuery.data?.status ??
    appraiserProfile?.status ??
    (hasNoProfile ? 'NOT_REGISTERED' : isAppraiser ? 'ACTIVE' : 'NOT_REGISTERED')
  const hasWorkspaceAccess = isAppraiser || resolvedStatus === 'ACTIVE'

  const orderedNavigation = hasWorkspaceAccess
    ? workspaceNavigation
    : [
        ...workspaceNavigation.filter((item) => !item.requiresRole),
        ...workspaceNavigation.filter((item) => item.requiresRole),
      ]

  const displayName = profile?.fullName || t('appraiser.workspaceShortLabel')
  const avatarSrc = appraiserProfile?.avatarUrl || profile?.avatarUrl

  return (
    <div className="appraiser-shell">
      <aside aria-label={t('appraiser.nav.label')} className="appraiser-sidebar">
        <div className="appraiser-sidebar-card">
          <div className="appraiser-sidebar-identity">
            <UserAvatar src={avatarSrc} name={displayName} size="md" />
            <div className="min-w-0 flex-1">
              <p title={displayName} className="truncate text-sm font-semibold text-foreground">
                {displayName}
              </p>
              <div className="mt-1 flex items-center">
                <AppraiserStatusBadge domain="appraiser" status={resolvedStatus} size="sm" />
              </div>
            </div>
            <Link
              to="/"
              className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
            >
              <ArrowLeft aria-hidden="true" className="size-3.5 shrink-0" />
              <span>{t('appraiser.layout.backShort')}</span>
            </Link>
          </div>

          <div className="pt-2 lg:pt-3">
            <p className="hidden px-2.5 pb-1.5 text-xs font-medium text-muted-foreground lg:block">
              {t('appraiser.nav.label')}
            </p>
            <nav aria-label={t('appraiser.nav.label')} className="appraiser-sidebar-nav">
              {orderedNavigation.map(({ to, label, icon: Icon, end, requiresRole }) => {
                const isLocked = requiresRole && !hasWorkspaceAccess

                if (isLocked) {
                  return (
                    <span
                      key={to}
                      aria-disabled="true"
                      title={t('appraiser.layout.lockedHint')}
                      className="appraiser-nav-item appraiser-nav-item-locked"
                    >
                      <Icon aria-hidden="true" className="size-4 shrink-0 opacity-65" />
                      <span className="truncate">{t(label)}</span>
                      <Lock aria-hidden="true" className="ml-auto size-3.5 shrink-0 opacity-65" />
                    </span>
                  )
                }

                return (
                  <NavLink
                    key={to}
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      cn('appraiser-nav-item', isActive && 'appraiser-nav-item-active')
                    }
                  >
                    <Icon aria-hidden="true" className="size-4 shrink-0 opacity-85" />
                    <span className="truncate">{t(label)}</span>
                  </NavLink>
                )
              })}
            </nav>
            {!hasWorkspaceAccess && (
              <p className="mt-2 hidden px-2.5 text-[11px] leading-4 text-muted-foreground lg:block">
                {t('appraiser.layout.lockedHint')}
              </p>
            )}
          </div>

          <div className="mt-3 hidden border-t border-border pt-3 lg:block">
            <Link
              to="/"
              className="inline-flex min-h-9 w-full items-center gap-2 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft aria-hidden="true" className="size-3.5 shrink-0" />
              <span className="truncate">{t('appraiser.layout.backToMarket')}</span>
            </Link>
          </div>
        </div>
      </aside>

      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  )
}
