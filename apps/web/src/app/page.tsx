import type { ProductDto } from '@shop/shared'
import Link from 'next/link'

import { AddToCart } from '@/components/add-to-cart'
import { ErrorBox } from '@/components/error-box'
import { ProductImage } from '@/components/product-image'
import { StockBadge } from '@/components/stock-badge'
import { ApiError, api } from '@/lib/api'
import { formatPrice } from '@/lib/format'

export const dynamic = 'force-dynamic'

/** Server Component: products come from inventory-service through the gateway on every request. */
export default async function ShopPage() {
  let products: ProductDto[] = []
  let error: string | undefined
  try {
    products = await api<ProductDto[]>('/products')
  } catch (e) {
    error = e instanceof ApiError ? e.message : 'Could not load products'
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Shop</h1>
        <p className="text-[var(--muted)]">
          Stock is reserved the moment you check out, and comes back if the payment fails.
        </p>
      </div>
      <ErrorBox message={error} />
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {products.map((p) => (
          <li key={p.id} className="flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-4">
            <Link href={`/products/${p.id}`} className="space-y-3">
              <ProductImage image={p.image} name={p.name} className="aspect-[4/3] text-6xl" />
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold">{p.name}</h2>
                <span className="shrink-0 font-semibold text-[var(--brand)]">{formatPrice(p.price)}</span>
              </div>
            </Link>
            <div className="mt-auto flex items-center justify-between gap-2">
              <AddToCart product={p} />
              <StockBadge stock={p.stock} />
            </div>
          </li>
        ))}
      </ul>
      {!error && products.length === 0 && <p className="text-[var(--muted)]">No products yet.</p>}
    </div>
  )
}
