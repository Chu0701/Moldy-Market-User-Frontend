import { Flag } from 'lucide-react'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router'

import { Button } from '@/components/ui/button'
import { useSubmitProductReport } from '@/features/products/hooks/useProductReports'

const reasons = ['MISLEADING', 'PROHIBITED', 'SPAM', 'OTHER']

export function ProductReportForm({ productId, userId }) {
  const { t } = useTranslation()
  const { pathname, search, hash } = useLocation()
  const formId = useId()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const mutation = useSubmitProductReport(productId, userId)

  if (!userId) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 text-xs text-muted-foreground hover:text-foreground"
        asChild
      >
        <Link to="/login" state={{ from: pathname + search + hash }}>
          <Flag aria-hidden="true" />
          {t('productReports.report')}
        </Link>
      </Button>
    )
  }

  if (mutation.isSuccess) {
    return (
      <p role="status" className="product-report-result">
        {t('productReports.sent')}{' '}
        <Link className="underline" to="/product-reports">
          {t('productReports.mine')}
        </Link>
      </p>
    )
  }

  return (
    <div className="product-report">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="-ml-2 text-xs text-muted-foreground hover:text-foreground"
        aria-expanded={open}
        aria-controls={formId}
        onClick={() => setOpen(!open)}
      >
        <Flag aria-hidden="true" />
        {t('productReports.report')}
      </Button>
      <form
        className="product-report-form"
        id={formId}
        hidden={!open}
        onSubmit={(event) => {
          event.preventDefault()
          if (!reason || (reason === 'OTHER' && !detail.trim()) || mutation.isPending) return
          mutation.mutate({ reason, detail: detail.trim() || null })
        }}
      >
        <label className="product-report-field">
          {t('productReports.reason')}
          <select value={reason} onChange={(event) => setReason(event.target.value)} required>
            <option value="">{t('productReports.selectReason')}</option>
            {reasons.map((value) => (
              <option key={value} value={value}>
                {t('productReports.reasons.' + value)}
              </option>
            ))}
          </select>
        </label>
        <label className="product-report-field">
          {t(reason === 'OTHER' ? 'productReports.detailsRequired' : 'productReports.details')}
          <textarea
            value={detail}
            onChange={(event) => setDetail(event.target.value)}
            maxLength={500}
            rows={3}
            required={reason === 'OTHER'}
          />
        </label>
        {mutation.isError && (
          <p role="alert" className="text-destructive">
            {t('productReports.errors.' + mutation.error?.code, {
              defaultValue: t('productReports.errors.generic'),
            })}
          </p>
        )}
        <Button type="submit" disabled={mutation.isPending}>
          {t(mutation.isPending ? 'productReports.sending' : 'productReports.send')}
        </Button>
      </form>
    </div>
  )
}
