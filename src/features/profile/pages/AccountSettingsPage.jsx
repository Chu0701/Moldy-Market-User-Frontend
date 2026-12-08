import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { ChangePasswordForm } from '@/features/profile/components/ChangePasswordForm'

export function AccountSettingsPage() {
  const { t } = useTranslation()
  return (
    <section className="profile-page" aria-labelledby="account-settings-title">
      <header className="space-y-2 border-b border-border pb-4">
        <Link
          to="/profile"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>{t('profile.edit.back')}</span>
        </Link>
        <h1
          id="account-settings-title"
          className="text-3xl font-semibold tracking-tight sm:text-4xl"
        >
          {t('account.title')}
        </h1>
      </header>
      <ChangePasswordForm />
    </section>
  )
}
