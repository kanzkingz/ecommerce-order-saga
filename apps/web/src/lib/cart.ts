'use client'

import { MAX_CART_LINES, MAX_QTY_PER_LINE } from '@shop/shared'
import type { ProductDto } from '@shop/shared'
import { useSyncExternalStore } from 'react'

/** Cart lives in localStorage: the server only learns about it at checkout. */
export type CartItem = { productId: string; name: string; image: string; price: number; quantity: number }

const KEY = 'shop-cart'
const EVENT = 'shop-cart-change'
const EMPTY: CartItem[] = []
let cache: { raw: string | null; items: CartItem[] } = { raw: null, items: EMPTY }

function read(): CartItem[] {
  const raw = localStorage.getItem(KEY)
  if (raw === cache.raw) return cache.items
  let items: CartItem[] = EMPTY
  try {
    items = raw ? JSON.parse(raw) : EMPTY
  } catch {}
  cache = { raw, items }
  return items
}

function write(items: CartItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items))
  window.dispatchEvent(new Event(EVENT))
}

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb)
  window.addEventListener('storage', cb) // other tabs
  return () => {
    window.removeEventListener(EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

export const useCart = () => useSyncExternalStore(subscribe, read, () => EMPTY)

export const cart = {
  /** returns an error message when the cart limits are hit */
  add(p: Pick<ProductDto, 'id' | 'name' | 'image' | 'price'>, quantity = 1): string | undefined {
    const items = read()
    const existing = items.find((i) => i.productId === p.id)
    if (!existing && items.length >= MAX_CART_LINES) return `A cart holds up to ${MAX_CART_LINES} products`
    const next = existing
      ? items.map((i) =>
          i.productId === p.id ? { ...i, quantity: Math.min(MAX_QTY_PER_LINE, i.quantity + quantity) } : i,
        )
      : [...items, { productId: p.id, name: p.name, image: p.image, price: p.price, quantity }]
    write(next)
  },
  setQuantity(productId: string, quantity: number) {
    const q = Math.max(1, Math.min(MAX_QTY_PER_LINE, Math.floor(quantity) || 1))
    write(read().map((i) => (i.productId === productId ? { ...i, quantity: q } : i)))
  },
  remove(productId: string) {
    write(read().filter((i) => i.productId !== productId))
  },
  clear() {
    write([])
  },
}
