export function StockBadge({ stock }: { stock: number }) {
  const [cls, text] =
    stock === 0
      ? ['bg-red-100 text-red-700', 'Sold out']
      : stock <= 5
        ? ['bg-amber-100 text-amber-800', `Only ${stock} left`]
        : ['bg-emerald-100 text-emerald-800', `${stock} in stock`]
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{text}</span>
}
