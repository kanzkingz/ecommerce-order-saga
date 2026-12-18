import type { AdminOverview } from '@shop/shared'
import Link from 'next/link'

import { BarChart, StackedBar } from '@/components/charts'
import { Card, PageHeader, StatCard, td, th } from '@/components/ui'
import { api } from '@/lib/api'
import { formatNumber, formatPrice } from '@/lib/format'

export default async function OverviewPage() {
  const o = await api<AdminOverview>('/admin/overview')
  const { PENDING, STOCK_RESERVED, PAID, CANCELLED } = o.orders.byStatus
  const placed = PENDING.count + STOCK_RESERVED.count + PAID.count + CANCELLED.count
  const conversion = placed ? Math.round((PAID.count / placed) * 100) : 0
  const short = (d: string) => d.slice(8) + '/' + d.slice(5, 7)

  return (
    <div className="space-y-6">
      <PageHeader title="Overview" subtitle="Sales, orders and stock" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue (paid)" value={formatPrice(PAID.revenue)} hint={`${formatPrice(STOCK_RESERVED.revenue)} awaiting payment`} />
        <StatCard label="Orders paid" value={formatNumber(PAID.count)} hint={`${conversion}% of ${formatNumber(placed)} orders placed`} />
        <StatCard label="Units in stock" value={formatNumber(o.inventory.unitsInStock)} hint={`${o.inventory.products} products`} />
        <StatCard label="Users" value={formatNumber(o.users)} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-semibold">Orders per day (last 14 days)</h2>
          <BarChart data={o.orders.daily.map((d) => ({ label: short(d.date), value: d.orders }))} />
        </Card>
        <Card>
          <h2 className="mb-4 font-semibold">Paid revenue per day</h2>
          <BarChart data={o.orders.daily.map((d) => ({ label: short(d.date), value: d.revenue }))} format={formatPrice} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <h2 className="mb-4 font-semibold">Orders by status</h2>
          <StackedBar
            parts={[
              { label: 'Paid', value: PAID.count, color: 'bg-emerald-500' },
              { label: 'Awaiting payment', value: STOCK_RESERVED.count, color: 'bg-amber-400' },
              { label: 'Pending', value: PENDING.count, color: 'bg-slate-400' },
              { label: 'Cancelled', value: CANCELLED.count, color: 'bg-red-400' },
            ]}
          />
          <Link href="/orders?status=CANCELLED" className="mt-4 inline-block text-sm text-[var(--brand)] underline">
            See cancelled orders →
          </Link>
        </Card>
        <Card className="overflow-x-auto p-0">
          <h2 className="px-5 pt-5 font-semibold">Top products</h2>
          <table className="mt-2 w-full text-sm">
            <thead>
              <tr className="border-b border-[var(--line)]">
                <th className={th}>Product</th>
                <th className={`${th} text-right`}>Units</th>
                <th className={`${th} text-right`}>Revenue</th>
              </tr>
            </thead>
            <tbody>
              {o.orders.topProducts.map((p) => (
                <tr key={p.productId} className="border-b border-[var(--line)] last:border-0">
                  <td className={td}>{p.name}</td>
                  <td className={`${td} text-right`}>{formatNumber(p.units)}</td>
                  <td className={`${td} text-right font-medium`}>{formatPrice(p.revenue)}</td>
                </tr>
              ))}
              {o.orders.topProducts.length === 0 && (
                <tr><td className={`${td} text-[var(--muted)]`} colSpan={3}>No paid orders yet.</td></tr>
              )}
            </tbody>
          </table>
        </Card>
        <Card className="overflow-x-auto p-0">
          <h2 className="px-5 pt-5 font-semibold">Low stock</h2>
          <table className="mt-2 w-full text-sm">
            <tbody>
              {o.inventory.lowStock.map((p) => (
                <tr key={p.id} className="border-b border-[var(--line)] last:border-0">
                  <td className={td}>
                    <Link href={`/products/${p.id}/edit`} className="hover:text-[var(--brand)]">{p.name}</Link>
                  </td>
                  <td className={`${td} text-right font-medium ${p.stock === 0 ? 'text-red-600' : 'text-amber-700'}`}>
                    {p.stock === 0 ? 'Sold out' : `${p.stock} left`}
                  </td>
                </tr>
              ))}
              {o.inventory.lowStock.length === 0 && (
                <tr><td className={`${td} text-[var(--muted)]`}>Everything is well stocked.</td></tr>
              )}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  )
}
