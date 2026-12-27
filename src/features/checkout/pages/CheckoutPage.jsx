import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ShieldCheck, TicketPercent } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useNavigation, useSearchParams } from 'react-router'

import { ImageWithFallback } from '@/components/common/ImageWithFallback'
import { ProductPrice } from '@/components/common/ProductPrice'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { ForbiddenState } from '@/components/feedback/ForbiddenState'
import { Button } from '@/components/ui/button'
import { useCart } from '@/features/cart/hooks/useCart'
import { useCartProducts } from '@/features/cart/hooks/useCartProducts'
import { useCreateCheckout } from '@/features/checkout/hooks/useCheckout'
import { OfferCountdown } from '@/features/offers/components/OfferCountdown'
import { useAcceptedOffersMap } from '@/features/offers/hooks/useOffers'
import { getProductMediaUrls } from '@/features/products/utils/productMedia'
import {
  estimateVoucherDiscount,
  estimateVoucherDiscounts,
  getCheckoutErrorKey,
  isAmbiguousCheckoutError,
} from '@/features/checkout/checkoutPayment'
import { cn } from '@/lib/utils'
import { checkVoucher, getAvailableVouchers } from '@/services/vouchers/voucherService'

import { CheckoutForm } from '@/features/checkout/components/CheckoutForm'

export function CheckoutPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const query = useCart()
  const create = useCreateCheckout()
  const navigate = useNavigate()
  const navigation = useNavigation()
  const [voucherInput, setVoucherInput] = useState('')
  const [appliedVouchers, setAppliedVouchers] = useState({ PLATFORM: null, STORE: null })
  const [voucherErrorKey, setVoucherErrorKey] = useState(null)
  const voucherCheck = useMutation({
    mutationFn: ({ code }) => checkVoucher({ code }),
  })
  const mounted = useRef(false)
  useEffect(() => {
    mounted.current = navigation.state === 'idle'
    return () => {
      mounted.current = false
    }
  }, [navigation.state])
  const requestedIds = params.getAll('productId')
  const validSelection =
    requestedIds.length > 0 &&
    requestedIds.length <= 20 &&
    new Set(requestedIds).size === requestedIds.length
  const selectedItems = validSelection
    ? (query.data?.items ?? []).filter((item) => requestedIds.includes(item.listingId))
    : []
  const productQueries = useCartProducts(selectedItems)
  const { offersByProductId, query: offersQuery } = useAcceptedOffersMap()
  const productsReady =
    selectedItems.length > 0 &&
    productQueries.every(
      (productQuery) => productQuery.isSuccess && productQuery.data?.status === 'ACTIVE',
    )
  const storeIds = useMemo(() => {
    if (!productsReady) return []
    return [...new Set(productQueries.map((q) => q.data?.storeId).filter(Boolean))]
  }, [productsReady, productQueries])

  const availableVouchersQuery = useQuery({
    queryKey: ['vouchers', 'available', storeIds],
    queryFn: ({ signal }) =>
      typeof getAvailableVouchers === 'function'
        ? getAvailableVouchers({ storeIds, signal })
        : Promise.resolve([]),
    enabled: productsReady,
    staleTime: 60_000,
    retry: false,
  })

  if (query.isPending) return <p role="status">{t('cart.loading')}</p>
  if (query.error?.status === 403) return <ForbiddenState />
  if (query.isError) {
    return (
      <ErrorState
        title={t('cart.loadError')}
        description={t('feedback.checkBack')}
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    )
  }

  const backLink = (
    <Link
      to="/cart"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      <span>{t('checkout.backToCart')}</span>
    </Link>
  )

  if (!validSelection || selectedItems.length !== requestedIds.length) {
    return (
      <section className="checkout-page" aria-labelledby="checkout-empty-title">
        <div className="grid gap-2">
          <div>{backLink}</div>
          <h1
            id="checkout-empty-title"
            className="scroll-mt-24 text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            {t('checkout.title')}
          </h1>
        </div>
        <EmptyState
          title={t('checkout.selectionTitle')}
          description={t('checkout.selectionDescription')}
        />
      </section>
    )
  }

  if (productQueries.some((productQuery) => productQuery.isPending)) {
    return <p role="status">{t('checkout.checking')}</p>
  }

  if (
    productQueries.some(
      (productQuery) => productQuery.isError || productQuery.data?.status !== 'ACTIVE',
    )
  ) {
    return (
      <section className="checkout-page" aria-labelledby="checkout-unavailable-title">
        <div className="grid gap-2">
          <div>{backLink}</div>
          <h1
            id="checkout-unavailable-title"
            className="scroll-mt-24 text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            {t('checkout.title')}
          </h1>
        </div>
        <ErrorState
          title={t('checkout.unavailableProduct')}
          description={t('checkout.reviewCart')}
          onRetry={() => productQueries.forEach((productQuery) => void productQuery.refetch())}
          isRetrying={productQueries.some((productQuery) => productQuery.isFetching)}
        />
      </section>
    )
  }

  const matchedOffers = selectedItems
    .map((item) => offersByProductId.get(item.listingId))
    .filter(Boolean)
  const hasAcceptedOffer = matchedOffers.length > 0
  const earliestOfferDeadline = matchedOffers.reduce((earliest, offer) => {
    if (!offer.acceptedExpiresAt) return earliest
    if (!earliest) return offer.acceptedExpiresAt
    return Date.parse(offer.acceptedExpiresAt) < Date.parse(earliest)
      ? offer.acceptedExpiresAt
      : earliest
  }, null)
  const listedTotal = selectedItems.reduce((total, item) => total + Number(item.totalPrice), 0)
  const estimate = selectedItems.reduce((total, item) => {
    const accepted = offersByProductId.get(item.listingId)
    return total + Number(accepted ? accepted.price : item.totalPrice)
  }, 0)
  const offerSavings = Math.max(0, listedTotal - estimate)
  const previewItems = selectedItems.map((item, index) => {
    const accepted = offersByProductId.get(item.listingId)
    return {
      price: Number(accepted ? accepted.price : item.totalPrice),
      storeId: productQueries[index]?.data?.storeId ?? null,
    }
  })
  const activeVouchers = hasAcceptedOffer ? [] : Object.values(appliedVouchers).filter(Boolean)
  const voucherPreview = estimateVoucherDiscounts(activeVouchers, previewItems)
  const estimatedDiscount = voucherPreview.discount
  const estimatedPayable = Math.max(0, estimate - estimatedDiscount)

  async function handleCheckVoucher(overrideCode) {
    const code = (typeof overrideCode === 'string' ? overrideCode : voucherInput).trim()
    if (!code) {
      setVoucherErrorKey('checkout.voucher.emptyCode')
      return
    }
    setVoucherErrorKey(null)
    try {
      const checked = await voucherCheck.mutateAsync({ code })
      const evaluation = estimateVoucherDiscount(checked, previewItems)
      if (!evaluation.applicable) {
        setVoucherErrorKey('checkout.voucherErrors.' + evaluation.reason)
        return
      }
      if (!['PLATFORM', 'STORE'].includes(checked.issuer)) {
        setVoucherErrorKey('checkout.voucherErrors.checkFailed')
        return
      }
      setAppliedVouchers((current) => ({ ...current, [checked.issuer]: checked }))
      setVoucherInput(checked.code)
    } catch (error) {
      setVoucherErrorKey(
        error?.code === 'VOUCHER_NOT_FOUND' || error?.status === 404
          ? 'checkout.voucherErrors.notFound'
          : 'checkout.voucherErrors.checkFailed',
      )
    }
  }

  const availableVouchers = availableVouchersQuery.data ?? []

  return (
    <section className="checkout-page" aria-labelledby="checkout-title">
      <div className="grid gap-2">
        <div>{backLink}</div>
        <h1
          id="checkout-title"
          className="scroll-mt-24 text-2xl font-semibold tracking-tight sm:text-3xl"
        >
          {t('checkout.title')}
        </h1>
        {hasAcceptedOffer && (
          <div role="status" className="offer-checkout-banner">
            <span className="font-medium text-success">
              {t('offers.checkout.applyingAccepted')}
            </span>
            <OfferCountdown
              targetIso={earliestOfferDeadline}
              prefix={t('offers.countdown.remaining')}
              onExpire={() => void offersQuery.refetch()}
            />
          </div>
        )}
      </div>
      <div className="checkout-grid">
        <div className="grid content-start gap-4">
          <CheckoutForm
            key={create.userId}
            isSubmitting={create.isPending}
            canSubmit={
              Boolean(create.userId) && !create.data && !isAmbiguousCheckoutError(create.error)
            }
            submitError={create.error ? t(getCheckoutErrorKey(create.error)) : undefined}
            onSubmit={async (values) => {
              const checkout = await create.mutateAsync({
                ...values,
                productIds: selectedItems.map((item) => item.listingId),
                ...(activeVouchers.find((voucher) => voucher.issuer === 'PLATFORM')?.code
                  ? {
                      platformVoucherCode: activeVouchers.find(
                        (voucher) => voucher.issuer === 'PLATFORM',
                      ).code,
                    }
                  : {}),
                ...(activeVouchers.find((voucher) => voucher.issuer === 'STORE')?.code
                  ? {
                      storeVoucherCode: activeVouchers.find((voucher) => voucher.issuer === 'STORE')
                        .code,
                    }
                  : {}),
              })
              if (mounted.current && checkout)
                navigate('/checkout/' + encodeURIComponent(checkout.id), {
                  state: {
                    expectedVouchers: activeVouchers.map(({ issuer, code }) => ({ issuer, code })),
                  },
                })
            }}
          />
          {create.isError && (
            <Link to="/orders" className="underline underline-offset-4">
              {t('checkout.checkOrders')}
            </Link>
          )}
        </div>
        <aside
          className="checkout-panel bg-surface-subtle lg:sticky lg:top-28"
          aria-labelledby="checkout-summary"
        >
          <h2 id="checkout-summary">{t('checkout.summaryTitle')}</h2>
          <ul className="grid gap-3">
            {selectedItems.map((item, index) => {
              const productData = productQueries[index].data
              const accepted = offersByProductId.get(item.listingId)
              return (
                <li key={item.listingId} className="flex items-center gap-3">
                  <div className="size-12 shrink-0 overflow-hidden rounded-lg border border-border bg-background">
                    <ImageWithFallback
                      src={getProductMediaUrls(productData)[0]}
                      alt={productData.title}
                      compact
                      className="size-full"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <Link
                      to={'/products/' + encodeURIComponent(item.listingId)}
                      className="line-clamp-2 block text-sm font-medium break-words text-foreground underline-offset-4 hover:underline"
                    >
                      {productData.title}
                    </Link>
                    {accepted && (
                      <span className="offer-agreed-pill">
                        {t('offers.checkout.agreedPriceBadge')}
                      </span>
                    )}
                  </div>
                  {accepted ? (
                    <div className="shrink-0 text-right">
                      <ProductPrice
                        value={accepted.price}
                        maximumFractionDigits={0}
                        className="block text-sm font-semibold text-success tabular-nums"
                      />
                      <ProductPrice
                        value={item.totalPrice}
                        maximumFractionDigits={0}
                        className="offer-price-original"
                      />
                    </div>
                  ) : (
                    <ProductPrice
                      value={item.totalPrice}
                      maximumFractionDigits={0}
                      className="shrink-0 text-sm font-semibold tabular-nums"
                    />
                  )}
                </li>
              )
            })}
          </ul>

          <div className="grid gap-2 border-t border-border pt-4">
            <label htmlFor="checkout-voucher-code" className="text-sm font-medium">
              {t('checkout.voucher.label')}
            </label>
            {hasAcceptedOffer ? (
              <p className="rounded-lg border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
                {t('offers.checkout.voucherDisabled')}
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  <input
                    id="checkout-voucher-code"
                    type="text"
                    value={voucherInput}
                    onChange={(event) => {
                      setVoucherInput(event.target.value)
                      if (voucherErrorKey) setVoucherErrorKey(null)
                    }}
                    placeholder={t('checkout.voucher.placeholder')}
                    disabled={create.isPending || voucherCheck.isPending}
                    className="min-h-10 min-w-0 flex-1 rounded-md border border-border bg-background px-3 text-sm uppercase"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => void handleCheckVoucher()}
                    disabled={create.isPending || voucherCheck.isPending}
                  >
                    {t(
                      voucherCheck.isPending
                        ? 'checkout.voucher.checking'
                        : 'checkout.voucher.apply',
                    )}
                  </Button>
                  {appliedVouchers.PLATFORM && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setAppliedVouchers((current) => ({ ...current, PLATFORM: null }))
                        setVoucherErrorKey(null)
                      }}
                      disabled={create.isPending}
                    >
                      {t('checkout.voucher.removePlatform', {
                        code: appliedVouchers.PLATFORM.code,
                      })}
                    </Button>
                  )}
                  {appliedVouchers.STORE && (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => {
                        setAppliedVouchers((current) => ({ ...current, STORE: null }))
                        setVoucherErrorKey(null)
                      }}
                      disabled={create.isPending}
                    >
                      {t('checkout.voucher.removeStore', { code: appliedVouchers.STORE.code })}
                    </Button>
                  )}
                </div>
                {availableVouchers.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t('checkout.voucher.availableLabel')}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {availableVouchers.slice(0, 12).map((voucher) => {
                        const isSelected = appliedVouchers[voucher.issuer]?.code === voucher.code
                        return (
                          <button
                            key={voucher.code}
                            type="button"
                            disabled={create.isPending || voucherCheck.isPending}
                            onClick={() => {
                              setVoucherInput(voucher.code)
                              void handleCheckVoucher(voucher.code)
                            }}
                            className={cn(
                              'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring',
                              isSelected
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-background text-foreground hover:border-foreground/40',
                            )}
                          >
                            <TicketPercent aria-hidden="true" className="size-3.5 shrink-0" />
                            <span className="font-mono">{voucher.code}</span>
                            <span className="opacity-75">
                              {t(
                                voucher.issuer === 'PLATFORM'
                                  ? 'checkout.voucher.platform'
                                  : 'checkout.voucher.store',
                              )}
                            </span>
                            <span className="opacity-75">
                              {voucher.discountType === 'PERCENT' ? (
                                `-${voucher.discountValue}%`
                              ) : (
                                <>
                                  -
                                  <ProductPrice
                                    value={voucher.discountValue}
                                    maximumFractionDigits={0}
                                  />
                                </>
                              )}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}
                {voucherErrorKey && (
                  <p role="alert" className="checkout-error text-sm">
                    {t(voucherErrorKey)}
                  </p>
                )}
                {activeVouchers.length > 0 && (
                  <p role="status" className="text-sm text-primary">
                    {t('checkout.voucher.appliedMultiple', {
                      codes: activeVouchers.map((voucher) => voucher.code).join(', '),
                    })}
                  </p>
                )}
              </>
            )}
          </div>

          <div className="grid gap-2 border-t border-border pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p>{t('cart.selectedCount', { count: selectedItems.length })}</p>
              <ProductPrice value={listedTotal} maximumFractionDigits={0} />
            </div>
            {offerSavings > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm font-medium text-success">
                <span>{t('offers.checkout.youSave')}</span>
                <span>
                  -<ProductPrice value={offerSavings} maximumFractionDigits={0} />
                </span>
              </div>
            )}
            {estimatedDiscount > 0 && activeVouchers.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-primary">
                <span>{t('checkout.voucher.estimatedDiscount')}</span>
                <span>
                  -<ProductPrice value={estimatedDiscount} maximumFractionDigits={0} />
                </span>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="font-medium">{t('checkout.estimatedTotal')}</p>
              <ProductPrice
                value={estimatedPayable}
                maximumFractionDigits={0}
                className="text-xl font-semibold"
              />
            </div>
          </div>
          <p className="text-sm text-muted-foreground">{t('checkout.priceHint')}</p>
          <p className="flex items-start gap-2 border-t border-border pt-3 text-xs leading-5 text-muted-foreground">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success" />
            <span>{t('products.detail.protectionDesc')}</span>
          </p>
        </aside>
      </div>
    </section>
  )
}
