'use client'

import { MAX_QTY_PER_LINE } from '@shop/shared'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'

import { checkoutAction } from '@/app/actions'
import { cart, useCart } from '@/lib/cart'
import { formatPrice } from '@/lib/format'
import { ErrorBox } from './error-box'
import { ProductImage } from './product-image'

export function CartView() {
  const items = useCart()
  const router = useRouter()
  const [pending, start] = useTransition()
  const [error, setError] = useState<string>()
  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0)

  const checkout = () =>
    start(async () => {
      setError(undefined)
      const res = await checkoutAction(items.map(({ productId, quantity }) => ({ productId, quantity })))
      if (res.login) return router.push('/login?next=/cart')
      if (res.error) return setError(res.error)
      cart.clear()
      router.push(`/orders/${res.orderId}`)
    })

  if (!items.length) {
    return (
      <p className="text-[var(--muted)]">
        Your cart is empty.{' '}
        <Link href="/" className="text-[var(--brand)] underline">
          Go shopping
        </Link>
      </p>
    )
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_320px]">
      <ul className="divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)] bg-[var(--card)]">
        {items.map((i) => (
          <li key={i.productId} className="flex items-center gap-4 p-4">
            <ProductImage image={i.image} name={i.name} className="size-16 shrink-0 text-3xl" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{i.name}</p>
              <p className="text-sm text-[var(--muted)]">{formatPrice(i.price)} each</p>
            </div>
            <input
              type="number"
              min={1}
              max={MAX_QTY_PER_LINE}
              value={i.quantity}
              onChange={(e) => cart.setQuantity(i.productId, Number(e.target.value))}
              aria-label={`Quantity of ${i.name}`}
              className="w-16 rounded-lg border border-[var(--line)] px-2 py-1.5 text-center"
            />
            <p className="w-24 text-right font-semibold">{formatPrice(i.price * i.quantity)}</p>
            <button
              onClick={() => cart.remove(i.productId)}
              aria-label={`Remove ${i.name}`}
              className="rounded-lg px-2 py-1 text-[var(--muted)] hover:bg-black/5"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
      <aside className="space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5">
        <div className="flex justify-between text-lg font-semibold">
          <span>Total</span>
          <span>{formatPrice(total)}</span>
        </div>
        <p className="text-xs text-[var(--muted)]">
          Checking out reserves the stock for 15 minutes. If you don’t pay in time, or the payment fails, it goes
          back on sale.
        </p>
        <ErrorBox message={error} />
        {error && (
          <Link href="/orders" className="block text-sm text-[var(--brand)] underline">
            See the cancelled order in My orders
          </Link>
        )}
        <button
          disabled={pending}
          onClick={checkout}
          className="w-full rounded-lg bg-[var(--brand)] py-3 font-semibold text-[var(--brand-ink)] disabled:opacity-60"
        >
          {pending ? 'Reserving stock…' : 'Check out'}
        </button>
      </aside>
    </div>
  )
}
