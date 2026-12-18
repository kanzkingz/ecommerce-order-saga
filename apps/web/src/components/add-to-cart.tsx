'use client'

import type { ProductDto } from '@shop/shared'
import { useState } from 'react'

import { cart, useCart } from '@/lib/cart'

export function AddToCart({ product, big = false }: { product: ProductDto; big?: boolean }) {
  const items = useCart()
  const [msg, setMsg] = useState<string>()
  const inCart = items.find((i) => i.productId === product.id)?.quantity ?? 0
  if (product.stock === 0) {
    return <p className="text-sm font-medium text-[var(--muted)]">Sold out</p>
  }
  const add = () => {
    const err = cart.add(product)
    setMsg(err ?? 'Added ✓')
    setTimeout(() => setMsg(undefined), 1500)
  }
  return (
    <div className="flex items-center gap-3">
      <button
        onClick={add}
        className={`rounded-lg bg-[var(--brand)] font-semibold text-[var(--brand-ink)] transition hover:brightness-110 ${big ? 'px-6 py-3' : 'px-3 py-1.5 text-sm'}`}
      >
        Add to cart
      </button>
      <span className="text-xs text-[var(--muted)]">{msg ?? (inCart ? `${inCart} in cart` : '')}</span>
    </div>
  )
}
