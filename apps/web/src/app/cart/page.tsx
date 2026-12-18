import type { Metadata } from 'next'

import { CartView } from '@/components/cart-view'

export const metadata: Metadata = { title: 'Cart · Saga Shop' }

export default function CartPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Your cart</h1>
      <CartView />
    </div>
  )
}
