import { PAYMENT_TIMEOUT_MS } from '@shop/shared'
import type { OrderDto } from '@shop/shared'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { PayButtons } from '@/components/pay-buttons'
import { ProductImage } from '@/components/product-image'
import { SagaTimeline } from '@/components/saga-timeline'
import { StatusBadge } from '@/components/status-badge'
import { ApiError, api } from '@/lib/api'
import { formatPrice, formatTime } from '@/lib/format'

export const dynamic = 'force-dynamic'

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  let order: OrderDto
  try {
    order = await api<OrderDto>(`/orders/${id}`)
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) redirect(`/login?next=/orders/${id}`)
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound()
    throw e
  }
  const reservedAt = order.history.find((h) => h.status === 'STOCK_RESERVED')?.at
  const payBy = reservedAt && new Date(new Date(reservedAt).getTime() + PAYMENT_TIMEOUT_MS).toISOString()

  return (
    <div className="space-y-6">
      <Link href="/orders" className="text-sm text-[var(--muted)] hover:text-[var(--ink)]">
        ← My orders
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Order #{order.id.slice(-6).toUpperCase()}</h1>
        <StatusBadge status={order.status} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <section className="space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5">
          <ul className="divide-y divide-[var(--line)]">
            {order.items.map((i) => (
              <li key={i.productId} className="flex items-center gap-4 py-3">
                <ProductImage image={i.image} name={i.name} className="size-12 shrink-0 text-2xl" />
                <p className="flex-1">
                  {i.name} <span className="text-[var(--muted)]">× {i.quantity}</span>
                </p>
                <span>{formatPrice(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-[var(--line)] pt-3 text-lg font-semibold">
            <span>Total</span>
            <span>{formatPrice(order.total)}</span>
          </div>

          {order.status === 'STOCK_RESERVED' && (
            <div className="space-y-3 rounded-xl bg-amber-50 p-4">
              <p className="text-sm text-amber-900">
                Your items are reserved{payBy && <> until <b>{formatTime(payBy)}</b></>}. Pick a payment result:
              </p>
              <PayButtons orderId={order.id} />
            </div>
          )}
          {order.status === 'PAID' && (
            <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-900">Paid. Thank you for your order!</p>
          )}
          {order.status === 'CANCELLED' && (
            <p className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
              Cancelled: {order.cancelReason}.{' '}
              {order.stockReleased ? 'Nothing is held: any reserved stock went back on sale.' : 'Returning the reserved stock…'}
            </p>
          )}
        </section>

        <SagaTimeline order={order} />
      </div>
    </div>
  )
}
