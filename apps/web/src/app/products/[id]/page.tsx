import type { ProductDto } from '@shop/shared'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AddToCart } from '@/components/add-to-cart'
import { ProductImage } from '@/components/product-image'
import { StockBadge } from '@/components/stock-badge'
import { ApiError, api } from '@/lib/api'
import { formatPrice } from '@/lib/format'

export const dynamic = 'force-dynamic'

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  let product: ProductDto
  try {
    product = await api<ProductDto>(`/products/${id}`)
  } catch (e) {
    if (e instanceof ApiError && (e.status === 404 || e.status === 400)) notFound()
    throw e
  }
  return (
    <div className="space-y-6">
      <Link href="/" className="text-sm text-[var(--muted)] hover:text-[var(--ink)]">
        ← Back to the shop
      </Link>
      <div className="grid gap-8 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6 md:grid-cols-2">
        <ProductImage image={product.image} name={product.name} className="aspect-square text-9xl" />
        <div className="space-y-5">
          <h1 className="text-3xl font-bold">{product.name}</h1>
          <p className="text-2xl font-semibold text-[var(--brand)]">{formatPrice(product.price)}</p>
          <StockBadge stock={product.stock} />
          {product.description && <p className="text-[var(--muted)]">{product.description}</p>}
          <AddToCart product={product} big />
        </div>
      </div>
    </div>
  )
}
