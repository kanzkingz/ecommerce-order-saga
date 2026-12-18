import { ORDER_STATUSES } from '@shop/shared'
import type { AdminOrderDto, Paginated } from '@shop/shared'
import Link from 'next/link'

import { StatusBadge } from '@/components/status-badge'
import { Card, PageHeader, Pagination, td, th } from '@/components/ui'
import { api } from '@/lib/api'
import { formatDate, formatPrice } from '@/lib/format'

type Search = { status?: string; page?: string }

const LABEL: Record<string, string> = {
  PENDING: 'Pending',
  STOCK_RESERVED: 'Awaiting payment',
  PAID: 'Paid',
  CANCELLED: 'Cancelled',
}

export default async function OrdersPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { status, page = '1' } = await searchParams
  const q = new URLSearchParams({ page, limit: '20' })
  if (status) q.set('status', status)
  const data = await api<Paginated<AdminOrderDto>>(`/admin/orders?${q}`)

  return (
    <div className="space-y-6">
      <PageHeader title="Orders" subtitle="Every order and where it is in the saga" />
      <form className="flex flex-wrap gap-3">
        <select name="status" defaultValue={status ?? ''} className="rounded-lg border border-[var(--line)] bg-white px-3 py-2 text-sm">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>{LABEL[s]}</option>
          ))}
        </select>
        <button className="rounded-lg bg-[var(--ink)] px-4 py-2 text-sm font-medium text-white">Filter</button>
      </form>
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--line)]">
              <th className={th}>Placed</th>
              <th className={th}>Order</th>
              <th className={th}>Customer</th>
              <th className={th}>Items</th>
              <th className={`${th} text-right`}>Total</th>
              <th className={th}>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((o) => (
              <tr key={o.id} className="border-b border-[var(--line)] last:border-0">
                <td className={`${td} whitespace-nowrap`}>{formatDate(o.createdAt)}</td>
                <td className={td}>
                  <Link href={`/orders/${o.id}`} className="font-mono text-xs hover:text-[var(--brand)]">
                    #{o.id.slice(-6).toUpperCase()}
                  </Link>
                </td>
                <td className={td}>
                  {o.user ? (
                    <>
                      <p>{o.user.name}</p>
                      <p className="text-xs text-[var(--muted)]">{o.user.email}</p>
                    </>
                  ) : (
                    <span className="font-mono text-xs text-[var(--muted)]">{o.userId}</span>
                  )}
                </td>
                <td className={`${td} max-w-xs truncate`}>{o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</td>
                <td className={`${td} text-right font-medium`}>{formatPrice(o.total)}</td>
                <td className={td}>
                  <StatusBadge status={o.status} />
                  {o.cancelReason && <p className="mt-1 text-xs text-[var(--muted)]">{o.cancelReason}</p>}
                  {o.status === 'CANCELLED' && !o.stockReleased && (
                    <p className="mt-1 text-xs text-amber-700">stock release pending</p>
                  )}
                </td>
              </tr>
            ))}
            {data.items.length === 0 && (
              <tr><td className={`${td} text-[var(--muted)]`} colSpan={6}>No orders match.</td></tr>
            )}
          </tbody>
        </table>
      </Card>
      <Pagination page={data.page} limit={data.limit} total={data.total} params={{ status }} />
    </div>
  )
}
