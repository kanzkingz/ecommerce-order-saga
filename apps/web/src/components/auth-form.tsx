'use client'

import Link from 'next/link'
import { useActionState } from 'react'

import { type FormState, loginAction, registerAction } from '@/app/actions'
import { ErrorBox } from './error-box'

const input =
  'w-full rounded-lg border border-[var(--line)] bg-white px-3 py-2 outline-none focus:border-[var(--brand)]'

export function AuthForm({ mode, next }: { mode: 'login' | 'register'; next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    mode === 'login' ? loginAction : registerAction,
    {},
  )
  const isLogin = mode === 'login'
  return (
    <form action={action} className="mx-auto max-w-sm space-y-4 rounded-2xl bg-[var(--card)] p-8 shadow-sm">
      <h1 className="text-2xl font-bold">{isLogin ? 'Log in' : 'Create an account'}</h1>
      <input type="hidden" name="next" value={next ?? ''} />
      {!isLogin && (
        <label className="block space-y-1 text-sm">
          <span>Name</span>
          <input name="name" required className={input} />
        </label>
      )}
      <label className="block space-y-1 text-sm">
        <span>Email</span>
        <input name="email" type="email" required className={input} />
      </label>
      <label className="block space-y-1 text-sm">
        <span>Password</span>
        <input name="password" type="password" required minLength={isLogin ? 1 : 6} className={input} />
      </label>
      <ErrorBox message={state.error} />
      <button
        disabled={pending}
        className="w-full rounded-lg bg-[var(--brand)] py-2.5 font-semibold text-[var(--brand-ink)] disabled:opacity-60"
      >
        {pending ? 'Please wait…' : isLogin ? 'Log in' : 'Sign up'}
      </button>
      <p className="text-center text-sm text-[var(--muted)]">
        {isLogin ? 'No account? ' : 'Already have one? '}
        <Link
          className="text-[var(--brand)] underline"
          href={`/${isLogin ? 'register' : 'login'}${next ? `?next=${encodeURIComponent(next)}` : ''}`}
        >
          {isLogin ? 'Sign up' : 'Log in'}
        </Link>
      </p>
    </form>
  )
}
