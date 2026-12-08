import { Lock, PackageCheck, ShieldCheck } from 'lucide-react'
import { useTranslation } from 'react-i18next'

const TRUST_PILLARS = [
  { key: 'hold', icon: Lock },
  { key: 'inspect', icon: PackageCheck },
  { key: 'dispute', icon: ShieldCheck },
]

export function EscrowTrustSection() {
  const { t } = useTranslation()

  return (
    <section
      aria-labelledby="escrow-trust-heading"
      className="border-t border-border py-10 sm:py-12"
    >
      <div className="mb-6 max-w-2xl">
        <p className="text-xs font-medium text-muted-foreground">{t('homeTrust.eyebrow')}</p>
        <h2 id="escrow-trust-heading" className="mt-2 text-2xl font-semibold sm:text-3xl">
          {t('homeTrust.title')}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{t('homeTrust.description')}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {TRUST_PILLARS.map(({ key, icon: Icon }, index) => (
          <div
            key={key}
            className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5 transition-colors hover:border-foreground/30"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                aria-hidden="true"
                className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-surface-subtle text-foreground/80"
              >
                <Icon className={key === 'dispute' ? 'size-5 text-success' : 'size-5'} />
              </span>
              <span className="font-heading text-sm font-semibold text-muted-foreground/60 tabular-nums">
                0{index + 1}
              </span>
            </div>
            <div>
              <h3 className="font-sans text-base font-semibold text-foreground">
                {t(`homeTrust.items.${key}.title`)}
              </h3>
              <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                {t(`homeTrust.items.${key}.desc`)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
