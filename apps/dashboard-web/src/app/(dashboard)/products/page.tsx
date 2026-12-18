import type { ProductDto } from '@shop/shared'
import Link from 'next/link'

import { DeleteProductButton } from '@/components/delete-product-button'
import { ProductImage } from '@/components/product-image'
import { StockBadge } from '@/components/stock-badge'
import { ButtonLink, Card, PageHeader, td, th } from '@/components/ui'
import { api } from '@/lib/api'
import { formatNumber, formatPrice } from '@/lib/format'

export default async function ProductsPage() {
  const products = await api<ProductDto[]>('/products')
  const units = products.reduce((n, p) => n + p.stock, 0)
  return (
    <div className="space-y-6">
      <PageHeader
        title="Products"
        subtitle={`${products.length} products · ${formatNumber(units)} units in stock`}
        action={<ButtonLink href="/products/new">+ New product</ButtonLink>}
      />
      <Card className="overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-[var(--line)]">
              <th className={th}>Product</th>
              <th className={`${th} text-right`}>Price</th>
              <th className={`${th} text-right`}>Stock</th>
              <th className={th} />
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id} className="border-b border-[var(--line)] last:border-0">
                <td className={td}>
                  <div className="flex items-center gap-3">
                    <ProductImage image={p.image} name={p.name} className="size-10 shrink-0 text-xl" />
                    <div className="min-w-0">
                      <p className="font-medium">{p.name}</p>
                      <p className="max-w-md truncate text-xs text-[var(--muted)]">{p.description}</p>
                    </div>
                  </div>
                </td>
                <td className={`${td} text-right`}>{formatPrice(p.price)}</td>
                <td className={`${td} text-right`}>
                  <StockBadge stock={p.stock} />
                </td>
                <td className={`${td} text-right whitespace-nowrap`}>
                  <div className="flex justify-end gap-2">
                    <Link href={`/products/${p.id}/edit`} className="rounded-lg border border-[var(--line)] px-3 py-1.5">
                      Edit
                    </Link>
                    <DeleteProductButton id={p.id} name={p.name} />
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr><td className={`${td} text-[var(--muted)]`} colSpan={4}>No products yet.</td></tr>
            )}
          </tbody>
        </table>
      </Card>
    </div>
  )
}
