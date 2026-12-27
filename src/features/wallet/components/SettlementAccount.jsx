import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Button } from '@/components/ui/button'
import { getSettlementAccount, updateSettlementAccount } from '@/services/wallet/walletService'

const inputClass = 'mt-1 w-full rounded-lg border border-input bg-background px-3 py-2'

export function SettlementAccount({ userId }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const key = ['wallet', userId, 'settlement-account']
  const query = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => getSettlementAccount({ signal }),
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  })
  const [confirmed, setConfirmed] = useState(false)
  const [mode, setMode] = useState(null)
  const [busy, setBusy] = useState(false)
  const submitting = useRef(false)
  const [notice, setNotice] = useState('')
  const data = query.data
  const label = (name) => t('wallet.settlementAccount.' + name)

  function edit(next) {
    setNotice('')
    setConfirmed(false)
    setMode(next)
  }

  async function save(event) {
    event.preventDefault()
    if (submitting.current || !mode || !data || query.isError) return
    const form = event.currentTarget
    const fields = new FormData(form)
    const linked = mode === 'link'
    if (linked && !confirmed) return
    const number = fields.get('account')
    if (linked && number !== fields.get('repeat')) {
      setNotice('mismatch')
      return
    }
    submitting.current = true
    setBusy(true)
    setNotice('')
    try {
      const updated = await updateSettlementAccount({
        linked,
        ...(linked
          ? {
              bankName: fields.get('bank').trim(),
              bankAccountNumber: number,
              detailsConfirmed: confirmed,
            }
          : {}),
        currentPassword: fields.get('password'),
      })
      if (form.isConnected) {
        client.setQueryData(key, updated)
        setMode(null)
        setNotice('saved')
      }
    } catch {
      setNotice('failed')
    } finally {
      if (form.isConnected) form.elements.namedItem('password').value = ''
      submitting.current = false
      setBusy(false)
    }
  }

  return (
    <section
      className="space-y-3 rounded-xl border border-border p-5 text-sm"
      aria-labelledby="settlement-account-title"
    >
      <h2 className="text-base font-semibold" id="settlement-account-title">
        {label('title')}
      </h2>
      {query.isPending ? (
        <p>{t('wallet.loading')}</p>
      ) : query.isError || !data ? (
        <div role="alert">
          {label('loadError')}
          <Button variant="outline" onClick={() => void query.refetch()}>
            {label('retry')}
          </Button>
        </div>
      ) : (
        <>
          <p className="font-medium">
            {data.holderName} ·{' '}
            {data.linked ? data.bankName + ' ' + data.maskedAccountNumber : label('wallet')}
          </p>
          <p className="text-muted-foreground">{label('hint')}</p>
          {mode ? (
            <form className="grid gap-3 sm:grid-cols-2" onSubmit={save}>
              {mode === 'link' ? (
                <>
                  <div className="space-y-1 rounded-lg border border-amber-400/60 bg-amber-50 p-3 text-amber-950 sm:col-span-2 dark:bg-amber-950 dark:text-amber-100">
                    <p className="font-semibold">{label('noticeTitle')}</p>
                    <p>{label('notice')}</p>
                  </div>
                  <label>
                    {label('bank')}
                    <input
                      className={inputClass}
                      name="bank"
                      autoComplete="off"
                      onChange={() => setConfirmed(false)}
                      maxLength={150}
                      required
                      pattern={'.*\\S.*'}
                    />
                  </label>
                  <label>
                    {label('account')}
                    <input
                      className={inputClass}
                      name="account"
                      inputMode="numeric"
                      autoComplete="off"
                      onChange={() => setConfirmed(false)}
                      required
                      pattern="[0-9]{6,50}"
                    />
                  </label>
                  <label>
                    {label('repeat')}
                    <input
                      className={inputClass}
                      name="repeat"
                      inputMode="numeric"
                      autoComplete="off"
                      onChange={() => setConfirmed(false)}
                      required
                      pattern="[0-9]{6,50}"
                    />
                  </label>
                </>
              ) : (
                <p className="sm:col-span-2">{label('unlinkWarning')}</p>
              )}
              <label>
                {label('password')}
                <input
                  className={inputClass}
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              {mode === 'link' && (
                <label className="flex items-start gap-2 sm:col-span-2">
                  <input
                    type="checkbox"
                    required
                    className="mt-1 size-4 shrink-0"
                    checked={confirmed}
                    disabled={busy}
                    onChange={(event) => setConfirmed(event.target.checked)}
                  />
                  {label('responsibility')}
                </label>
              )}
              <div className="flex gap-2 sm:col-span-2">
                <Button
                  type="submit"
                  disabled={busy || query.isFetching || (mode === 'link' && !confirmed)}
                >
                  {label('confirm')}
                </Button>
                <Button type="button" variant="outline" disabled={busy} onClick={() => edit(null)}>
                  {label('cancel')}
                </Button>
              </div>
            </form>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => edit('link')}>
                {label(data.linked ? 'change' : 'link')}
              </Button>
              {data.linked && (
                <Button type="button" variant="outline" onClick={() => edit('unlink')}>
                  {label('unlink')}
                </Button>
              )}
            </div>
          )}
        </>
      )}
      {notice && <p role={notice === 'saved' ? 'status' : 'alert'}>{label(notice)}</p>}
    </section>
  )
}
