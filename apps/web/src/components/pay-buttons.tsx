'use client'

import { useState, useTransition } from 'react'

import { payAction } from '@/app/actions'
import { ErrorBox } from './error-box'

/** Stand-in for a payment gateway: pick the outcome. */
export function PayButtons({ orderId }: { orderId: string }) {
  const [pending, start] = useTransition()
  const [error, setError] = useState<string>()
  const pay = (success: boolean) =>
    start(async () => {
      const res = await payAction(orderId, success)
      setError(res.error)
    })
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          disabled={pending}
          onClick={() => pay(true)}
          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
        >
          {pending ? 'Paying…' : 'Pay (simulate success)'}
        </button>
        <button
          disabled={pending}
          onClick={() => pay(false)}
          className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-60"
        >
          Simulate payment failure
        </button>
      </div>
      <ErrorBox message={error} />
    </div>
  )
}
