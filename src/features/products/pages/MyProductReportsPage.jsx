import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'

import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Button } from '@/components/ui/button'
import { useSession } from '@/features/auth/hooks/useSession'
import { useMyProductReports } from '@/features/products/hooks/useProductReports'

export function MyProductReportsPage() {
  const { t, i18n } = useTranslation()
  const { profileQuery } = useSession()
  const [params, setParams] = useSearchParams()
  const requestedPage = Number(params.get('page'))
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const query = useMyProductReports(profileQuery.data?.id, page)
  const dateFormat = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'short',
    timeStyle: 'short',
  })

  return (
    <section
      className="mx-auto w-full max-w-5xl space-y-5 py-2"
      aria-labelledby="my-product-reports-title"
    >
      <div className="space-y-2">
        <Link
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          to="/profile"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          <span>{t('productReports.backToProfile')}</span>
        </Link>
        <div className="space-y-1">
          <h1
            id="my-product-reports-title"
            className="text-2xl font-semibold tracking-tight sm:text-3xl"
          >
            {t('productReports.mine')}
          </h1>
          <p className="text-sm text-muted-foreground">{t('productReports.mineDescription')}</p>
        </div>
      </div>

      {query.isPending && (
        <p role="status" className="text-sm text-muted-foreground">
          {t('feedback.loading')}
        </p>
      )}
      {query.isError && (
        <ErrorState
          title={t('feedback.errorTitle')}
          description={t('productReports.errors.generic')}
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
      )}
      {query.isSuccess && (
        <>
          {query.data.content.length === 0 ? (
            <EmptyState
              title={t('productReports.empty')}
              description={t('productReports.mineDescription')}
            />
          ) : (
            <ul className="product-reports-list">
              {query.data.content.map((report) => (
                <li key={report.id}>
                  <h2>{report.productTitle}</h2>
                  <p>
                    {t('productReports.status.' + report.status)} ·{' '}
                    <time dateTime={report.createdAt}>
                      {dateFormat.format(new Date(report.createdAt))}
                    </time>
                  </p>
                  <p>{t('productReports.reasons.' + report.reason)}</p>
                  {report.resolution && (
                    <p className="whitespace-pre-wrap wrap-anywhere">
                      {t('productReports.resolution')} · {report.resolution}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          {(page > 1 || query.data.hasNext) && (
            <div className="product-reports-pagination">
              <Button
                variant="outline"
                disabled={page <= 1}
                onClick={() => setParams({ page: page - 1 })}
              >
                {t('productReports.previous')}
              </Button>
              <span>{t('productReports.page', { page })}</span>
              <Button
                variant="outline"
                disabled={!query.data.hasNext}
                onClick={() => setParams({ page: page + 1 })}
              >
                {t('productReports.next')}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
