import type { AdminOrderDto } from '@shop/shared'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ProductImage } from '@/components/product-image'
import { SagaTimeline } from '@/components/saga-timeline'
import { StatusBadge } from '@/components/status-badge'
import { Card, PageHeader } from '@/components/ui'
import { ApiError, api } from '@/lib/api'
import { formatDate, formatPrice } from '@/lib/format'

export default async function AdminOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  let o: AdminOrderDto
  try {
    o = await api<AdminOrderDto>(`/admin/orders/${id}`)
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound()
    throw e
  }
  return (
    <div className="space-y-6">
      <Link href="/orders" className="text-sm text-[var(--muted)] hover:text-[var(--ink)]">← Orders</Link>
      <PageHeader title={`Order #${o.id.slice(-6).toUpperCase()}`} subtitle={`${formatDate(o.createdAt)} · ${o.user?.email ?? o.userId}`} action={<StatusBadge status={o.status} />} />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <Card className="space-y-3">
          <ul className="divide-y divide-[var(--line)]">
            {o.items.map((i) => (
              <li key={i.productId} className="flex items-center gap-4 py-3">
                <ProductImage image={i.image} name={i.name} className="size-10 shrink-0 text-xl" />
                <p className="flex-1">{i.name} <span className="text-[var(--muted)]">× {i.quantity} @ {formatPrice(i.price)}</span></p>
                <span>{formatPrice(i.price * i.quantity)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-[var(--line)] pt-3 font-semibold">
            <span>Total</span>
            <span>{formatPrice(o.total)}</span>
          </div>
          {o.status === 'CANCELLED' && (
            <p className="text-sm text-[var(--muted)]">
              {o.cancelReason} · stock {o.stockReleased ? 'released' : 'release pending (sweeper retries)'}
            </p>
          )}
        </Card>
        <SagaTimeline order={o} />
      </div>
    </div>
  )
}
