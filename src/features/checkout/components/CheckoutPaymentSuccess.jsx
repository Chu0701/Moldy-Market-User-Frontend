import { CheckCircle2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ProductPrice } from '@/components/common/ProductPrice'
import { CheckoutPaymentOrders } from '@/features/checkout/components/CheckoutPaymentOrders'

/** @param {{ checkout: object }} props */
export function CheckoutPaymentSuccess({ checkout }) {
  const { t } = useTranslation()

  return (
    <section className="checkout-page" aria-labelledby="bank-transfer-success-title">
      <div className="mx-auto grid w-full max-w-3xl gap-6">
        <header className="checkout-panel grid justify-items-center gap-4 text-center">
          <div className="grid size-16 place-items-center rounded-full bg-success/10 text-success">
            <CheckCircle2 aria-hidden="true" className="size-8" />
          </div>
          <div className="grid justify-items-center gap-2">
            <h1
              id="bank-transfer-success-title"
              className="text-balance text-2xl font-semibold tracking-tight sm:text-3xl"
            >
              {t('checkoutPayment.bankTransferSuccessTitle')}
            </h1>
            <p role="status" className="max-w-xl text-sm leading-relaxed text-muted-foreground">
              {t('checkoutPayment.bankTransferSuccessDescription')}
            </p>
          </div>
          <p className="flex flex-wrap items-center justify-center gap-2 border-t border-border pt-4 text-sm">
            <span>{t('checkoutPayment.bankTransferSuccessAmount')}</span>
            <ProductPrice
              value={checkout.totalAmount}
              maximumFractionDigits={0}
              className="text-lg font-semibold"
            />
          </p>
          <Link
            to="/orders"
            className="inline-flex min-h-10 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t('checkoutPayment.goToOrders')}
          </Link>
        </header>
        <CheckoutPaymentOrders orders={checkout.orders} />
        <div className="text-center">
          <Link
            to="/"
            className="text-sm underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {t('checkoutPayment.continueShopping')}
          </Link>
        </div>
      </div>
    </section>
  )
}
