'use client'

import type { ProductDto } from '@shop/shared'
import Link from 'next/link'
import { useActionState } from 'react'

import { type FormState, saveProductAction } from '@/app/actions'
import { ErrorBox } from './error-box'

const input = 'w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 outline-none focus:border-[var(--brand)]'

export function ProductForm({ product }: { product?: ProductDto }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProductAction, {})
  return (
    <form action={action} className="max-w-2xl space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--card)] p-6">
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <label className="block space-y-1 text-sm">
          <span>Name</span>
          <input name="name" required minLength={2} maxLength={120} defaultValue={product?.name} className={input} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Emoji or image URL</span>
          <input name="image" maxLength={500} defaultValue={product?.image ?? '📦'} className={input} />
        </label>
      </div>
      <label className="block space-y-1 text-sm">
        <span>Description</span>
        <textarea name="description" rows={3} maxLength={2000} defaultValue={product?.description} className={input} />
      </label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-1 text-sm">
          <span>Price (THB)</span>
          <input name="price" type="number" min={0} step="0.01" required defaultValue={product?.price ?? 0} className={input} />
        </label>
        <label className="block space-y-1 text-sm">
          <span>Stock</span>
          <input name="stock" type="number" min={0} step="1" required defaultValue={product?.stock ?? 10} className={input} />
          {product && (
            <span className="text-xs text-[var(--muted)]">
              Applied as a change from the current stock, so orders reserving at the same time are not lost.
            </span>
          )}
        </label>
      </div>
      <ErrorBox message={state.error} />
      <div className="flex gap-3">
        <button disabled={pending} className="rounded-lg bg-[var(--brand)] px-5 py-2 font-semibold text-[var(--brand-ink)] disabled:opacity-60">
          {pending ? 'Saving…' : product ? 'Save changes' : 'Create product'}
        </button>
        <Link href="/products" className="rounded-lg border border-[var(--line)] px-5 py-2">
          Cancel
        </Link>
      </div>
    </form>
  )
}
