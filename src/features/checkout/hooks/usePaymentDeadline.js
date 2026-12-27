import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'
import { getCheckoutStage } from '@/features/checkout/checkoutPayment'

export function usePaymentDeadline(deadline, active, deadlineMs) {
  const synchronized = Number.isFinite(deadlineMs)
  const end = synchronized ? deadlineMs : Date.parse(deadline)
  const timeLeft = useCallback(() => {
    if (!active || !Number.isFinite(end)) return null
    return Math.max(0, end - (synchronized ? performance.now() : Date.now()))
  }, [active, end, synchronized])
  const subscribe = useCallback(
    (notify) => {
      let timer
      function schedule() {
        const left = timeLeft()
        if (!left) return
        // Wake on the next displayed second, including fractional deadlines.
        timer = window.setTimeout(
          () => {
            notify()
            schedule()
          },
          Math.ceil(left % 1000 || 1000),
        )
      }
      schedule()
      return () => window.clearTimeout(timer)
    },
    [timeLeft],
  )
  return useSyncExternalStore(subscribe, () => {
    const left = timeLeft()
    return left === null ? null : Math.ceil(left / 1000)
  })
}

export function usePaymentVerification({ data, refetch }) {
  const stage = data ? getCheckoutStage(data) : null
  const remaining = usePaymentDeadline(data?.expiredAt, stage === 'bankPending', data?.deadlineMs)
  const checked = useRef(null)
  const key = remaining === 0 ? data.id + ':' + data.expiredAt : null
  useEffect(() => {
    if (!key || checked.current === key) return
    checked.current = key
    // Join any in-flight status request. Normal polling continues if still pending.
    void refetch({ cancelRefetch: false })
  }, [key, refetch])
  return { stage: key ? 'verifying' : stage, remaining }
}
