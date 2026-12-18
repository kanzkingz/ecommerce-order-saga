import type { Metadata } from 'next'
import { hasRole } from '@shop/shared'
import Link from 'next/link'

import { logoutAction } from './actions'
import './globals.css'
import { Avatar } from '@/components/avatar'
import { CartLink } from '@/components/cart-link'
import { getUser } from '@/lib/session'

export const metadata: Metadata = {
  title: 'Saga Shop',
  description: 'A small shop showing an order saga: reserve stock, pay, roll back',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser().catch(() => null)
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header className="border-b border-[var(--line)] bg-[var(--card)]">
          <nav className="mx-auto flex max-w-5xl items-center gap-6 px-5 py-4">
            <Link href="/" className="flex items-center gap-2 font-bold">
              <span className="grid size-8 place-items-center rounded-lg bg-[var(--brand)] text-[var(--brand-ink)]">
                🛍
              </span>
              Saga Shop
            </Link>
            <div className="ml-auto flex items-center gap-5 text-sm">
              <Link href="/" className="hover:text-[var(--brand)]">
                Shop
              </Link>
              <CartLink />
              {user ? (
                <>
                  <Link href="/orders" className="hover:text-[var(--brand)]">
                    My orders
                  </Link>
                  <Link
                    href="/profile"
                    className="flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-[var(--muted)] hover:bg-black/5 hover:text-[var(--ink)]"
                  >
                    <Avatar user={user} className="size-7 text-xs" />
                    {user.name}
                    {hasRole(user, 'admin') && ' (admin)'}
                  </Link>
                  <form action={logoutAction}>
                    <button className="rounded-lg border border-[var(--line)] px-3 py-1.5 hover:bg-black/5">
                      Log out
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <Link href="/login" className="hover:text-[var(--brand)]">
                    Log in
                  </Link>
                  <Link
                    href="/register"
                    className="rounded-lg bg-[var(--brand)] px-3 py-1.5 font-medium text-[var(--brand-ink)]"
                  >
                    Sign up
                  </Link>
                </>
              )}
            </div>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-5 py-10">{children}</main>
      </body>
    </html>
  )
}
