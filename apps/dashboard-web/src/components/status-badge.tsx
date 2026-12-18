import type { OrderStatus } from '@shop/shared'

const styles: Record<OrderStatus, [string, string]> = {
  PENDING: ['bg-slate-100 text-slate-700', 'Pending'],
  STOCK_RESERVED: ['bg-amber-100 text-amber-800', 'Awaiting payment'],
  PAID: ['bg-emerald-100 text-emerald-800', 'Paid'],
  CANCELLED: ['bg-red-100 text-red-700', 'Cancelled'],
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const [cls, label] = styles[status]
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${cls}`}>{label}</span>
}
