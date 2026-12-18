import type { OrderDto } from '@shop/shared'
import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { StatusBadge } from '@/components/status-badge'
import { ApiError, api } from '@/lib/api'
import { formatDate, formatPrice } from '@/lib/format'

export const metadata: Metadata = { title: 'My orders · Saga Shop' }

export default async function OrdersPage() {
  let orders: OrderDto[]
  try {
    orders = await api<OrderDto[]>('/orders')
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect('/login?next=/orders')
    throw e
  }
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">My orders</h1>
      {orders.length === 0 && (
        <p className="text-[var(--muted)]">
          No orders yet.{' '}
          <Link href="/" className="text-[var(--brand)] underline">
            Go shopping
          </Link>
        </p>
      )}
      <ul className="space-y-3">
        {orders.map((o) => (
          <li key={o.id}>
            <Link
              href={`/orders/${o.id}`}
              className="flex items-center gap-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4 transition hover:shadow-md"
            >
              <span className="text-3xl" aria-hidden>
                {o.items[0]?.image}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">
                  {o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                </p>
                <p className="text-sm text-[var(--muted)]">
                  {formatDate(o.createdAt)}
                  {o.cancelReason && ` · ${o.cancelReason}`}
                </p>
              </div>
              <span className="font-semibold">{formatPrice(o.total)}</span>
              <StatusBadge status={o.status} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
