'use client'

import Link from 'next/link'

import { useCart } from '@/lib/cart'

export function CartLink() {
  const count = useCart().reduce((n, i) => n + i.quantity, 0)
  return (
    <Link href="/cart" className="relative flex items-center gap-1.5 hover:text-[var(--brand)]">
      🛒 Cart
      {count > 0 && (
        <span className="grid min-w-5 place-items-center rounded-full bg-[var(--brand)] px-1.5 text-[11px] font-bold text-[var(--brand-ink)]">
          {count}
        </span>
      )}
    </Link>
  )
}
