import type { OrderDto, OrderStatus } from '@shop/shared'

import { formatTime } from '@/lib/format'

const dot: Record<OrderStatus, string> = {
  PENDING: 'bg-slate-400',
  STOCK_RESERVED: 'bg-amber-500',
  PAID: 'bg-emerald-600',
  CANCELLED: 'bg-red-500',
}

/** The saga as it happened, one row per state change / compensation step. */
export function SagaTimeline({ order }: { order: OrderDto }) {
  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5">
      <h2 className="mb-4 font-semibold">Order timeline</h2>
      <ol className="relative space-y-5 border-l border-[var(--line)] pl-5">
        {order.history.map((h, i) => (
          <li key={i} className="relative">
            <span className={`absolute top-1.5 -left-[26px] size-3 rounded-full ring-4 ring-white ${dot[h.status]}`} />
            <p className="text-sm font-medium">{h.note ?? h.status}</p>
            <p className="text-xs text-[var(--muted)]">
              {h.status.replace('_', ' ').toLowerCase()} · {formatTime(h.at)}
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}
