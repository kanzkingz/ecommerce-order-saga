'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const MENU = [
  { href: '/', label: 'Overview', icon: '📊' },
  { href: '/products', label: 'Products', icon: '📦' },
  { href: '/orders', label: 'Orders', icon: '🧾' },
  { href: '/users', label: 'Users', icon: '👥' },
]

export function Sidebar({ logout }: { logout: () => Promise<void> }) {
  const pathname = usePathname()
  const active = (href: string) => (href === '/' ? pathname === '/' : pathname.startsWith(href))
  return (
    <aside className="flex w-full shrink-0 flex-col bg-[var(--side)] text-white md:sticky md:top-0 md:h-screen md:w-60">
      <div className="flex items-center gap-3 px-5 py-6">
        <span className="grid size-9 place-items-center rounded-lg bg-[var(--brand)]">🛍</span>
        <div>
          <p className="leading-tight font-bold">Saga Shop</p>
          <p className="text-xs tracking-wide text-white/50 uppercase">Admin</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3">
        {MENU.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            aria-current={active(m.href) ? 'page' : undefined}
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-white/70 transition hover:bg-white/10 hover:text-white aria-[current=page]:bg-white/10 aria-[current=page]:font-medium aria-[current=page]:text-white aria-[current=page]:shadow-[inset_3px_0_0_var(--brand)]"
          >
            <span aria-hidden>{m.icon}</span>
            {m.label}
          </Link>
        ))}
      </nav>
      <form action={logout} className="p-3">
        <button className="w-full rounded-lg px-3 py-2.5 text-left text-sm text-white/70 hover:bg-white/10 hover:text-white">
          ↩ Log out
        </button>
      </form>
    </aside>
  )
}
