'use client'

import { useActionState } from 'react'

import { type FormState, loginAction } from '@/app/actions'
import { ErrorBox } from './error-box'

const input = 'w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 outline-none focus:border-[var(--brand)]'

export function LoginForm({ initialError }: { initialError?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(loginAction, { error: initialError })
  return (
    <form action={action} className="w-full max-w-sm space-y-4 rounded-2xl bg-[var(--card)] p-8 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-lg bg-[var(--brand)] text-xl">🛍</span>
        <div>
          <h1 className="text-xl font-bold">Admin dashboard</h1>
          <p className="text-sm text-[var(--muted)]">Saga Shop</p>
        </div>
      </div>
      <label className="block space-y-1 text-sm">
        <span>Email</span>
        <input name="email" type="email" required className={input} />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Password</span>
        <input name="password" type="password" required className={input} />
      </label>
      <ErrorBox message={state.error} />
      <button disabled={pending} className="w-full rounded-lg bg-[var(--brand)] py-2.5 font-semibold text-[var(--brand-ink)] disabled:opacity-60">
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
    </form>
  )
}
