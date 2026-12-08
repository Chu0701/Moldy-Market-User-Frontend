import { useTranslation } from 'react-i18next'

import { cn } from '@/lib/utils'

/** @param {{ value: number, className?: string, maximumFractionDigits?: number }} props */
export function ProductPrice({ value, className, maximumFractionDigits = 2 }) {
  const { i18n } = useTranslation()

  const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN'
  const numericValue = Number(value)
  const displayValue =
    maximumFractionDigits === 0 && Number.isFinite(numericValue) ? Math.round(numericValue) : value

  const formattedPrice = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits,
  }).format(displayValue)

  return <span className={cn('tabular-nums', className)}>{formattedPrice}</span>
}
