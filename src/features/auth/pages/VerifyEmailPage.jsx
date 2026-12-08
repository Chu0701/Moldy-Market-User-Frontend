import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

import { VerifyEmailForm } from '@/features/auth/components/VerifyEmailForm'

export function VerifyEmailPage() {
  const { t } = useTranslation()
  const [verified, setVerified] = useState(false)

  return (
    <section className="login-page" aria-labelledby="verify-email-title">
      <h1 id="verify-email-title">{t('auth.verify.title')}</h1>
      <VerifyEmailForm onVerified={() => setVerified(true)} />
      {!verified && (
        <div className="auth-card-footer">
          <Link to="/login" className="login-register-link">
            {t('navigation.login')}
          </Link>

          <Link to="/register" className="login-register-link">
            {t('navigation.register')}
          </Link>
        </div>
      )}
    </section>
  )
}
