import { CircleAlert } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'

export function AboutPage() {
  const { t } = useTranslation()
  const titleRef = useRef(null)

  useEffect(() => {
    titleRef.current?.focus()
  }, [])

  return (
    <article className="about-page" aria-labelledby="about-title">
      <header className="about-intro">
        <h1 ref={titleRef} id="about-title" tabIndex={-1}>
          {t('about.title')}
        </h1>
        <p>{t('about.intro')}</p>
      </header>

      <section className="about-payment" aria-labelledby="about-payment-title">
        <CircleAlert aria-hidden="true" />
        <div>
          <h2 id="about-payment-title">{t('about.payment.title')}</h2>
          <p>{t('about.payment.description')}</p>
          <p className="about-payment-action">{t('about.payment.action')}</p>
        </div>
      </section>

      <section className="about-data" aria-labelledby="about-data-title">
        <h2 id="about-data-title">{t('about.data.title')}</h2>
        <div>
          <p>{t('about.data.purpose')}</p>
          <p>{t('about.data.commercial')}</p>
        </div>
      </section>
    </article>
  )
}
