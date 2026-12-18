'use client'

import { ALL_ROLES } from '@shop/shared'
import type { Role } from '@shop/shared'
import { useActionState, useState } from 'react'

import { setRolesAction } from '@/app/actions'

const tone: Record<Role, string> = {
  admin: 'border-violet-300 bg-violet-100 text-violet-800',
  user: 'border-zinc-300 bg-zinc-100 text-zinc-700',
}

/** Toggle a user's roles; Save appears once something changed. */
export function RolesEditor({ userId, roles, isSelf }: { userId: string; roles: Role[]; isSelf: boolean }) {
  const [state, action, pending] = useActionState(setRolesAction.bind(null, userId), {})
  const [picked, setPicked] = useState<Role[]>(roles)
  const dirty = picked.length !== roles.length || picked.some((r) => !roles.includes(r))

  return (
    <form action={action} className="flex items-center gap-1.5 whitespace-nowrap">
      {ALL_ROLES.map((r) => {
        const on = picked.includes(r)
        const locked = isSelf && r === 'admin' // can't drop your own admin role
        return (
          <label
            key={r}
            title={locked ? "You can't remove your own admin role" : undefined}
            className={`cursor-pointer select-none rounded-full border px-2.5 py-1 text-xs font-semibold ${on ? tone[r] : 'border-dashed border-zinc-300 text-zinc-400'} ${locked ? 'cursor-not-allowed' : ''}`}
          >
            <input
              type="checkbox"
              name={r}
              checked={on}
              disabled={locked}
              onChange={() => setPicked(on ? picked.filter((x) => x !== r) : [...picked, r])}
              className="sr-only"
            />
            {locked && <input type="hidden" name={r} value="on" />}
            {r}
          </label>
        )
      })}
      {dirty && (
        <button
          disabled={pending || picked.length === 0}
          className="rounded-lg bg-[var(--ink)] px-2.5 py-1 text-xs font-medium text-white disabled:opacity-40"
        >
          {pending ? '…' : 'Save'}
        </button>
      )}
      {state.error && <span className="text-xs text-red-700">{state.error}</span>}
    </form>
  )
}
