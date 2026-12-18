'use client'

import { useTransition } from 'react'

import { deleteProductAction } from '@/app/actions'

export function DeleteProductButton({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition()
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (!confirm(`Delete "${name}"? This cannot be undone.`)) return
        start(async () => {
          const res = await deleteProductAction(id)
          if (res.error) alert(res.error)
        })
      }}
      className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50 disabled:opacity-40"
    >
      {pending ? '…' : 'Delete'}
    </button>
  )
}
