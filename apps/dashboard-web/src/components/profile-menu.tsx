import type { UserDto } from '@shop/shared'
import Link from 'next/link'
import type { ReactNode } from 'react'

import { Avatar } from './avatar'
import { card } from './profile-styles'

export type MenuItem = { href: string; label: string; icon: ReactNode; active?: boolean }

/** Left card: who you are + where to go (layout from the CRUD project's MenuCard). */
export function ProfileMenu({ user, items, logout }: { user: UserDto; items: MenuItem[]; logout: () => Promise<void> }) {
  return (
    <section className={`${card} p-6`}>
      <div className="flex items-center gap-5 border-b border-[var(--line)] pb-6">
        <Avatar user={user} className="size-20 text-2xl" />
        <div className="min-w-0">
          <p className="truncate text-lg font-medium">{user.name}</p>
          <p className="truncate text-sm text-[var(--muted)]">{user.email}</p>
          <div className="mt-1.5 flex gap-1">
            {user.roles.map((r) => (
              <span key={r} className="rounded-full bg-black/5 px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)] uppercase">
                {r}
              </span>
            ))}
          </div>
        </div>
      </div>
      <ul className="mt-4 space-y-1">
        {items.map((m) => (
          <li key={m.href}>
            <Link
              href={m.href}
              aria-current={m.active ? 'page' : undefined}
              className="flex items-center gap-4 rounded-xl px-4 py-3.5 transition hover:bg-black/5 aria-[current=page]:bg-black/5 aria-[current=page]:shadow-[inset_3px_0_0_var(--brand)]"
            >
              {m.icon}
              <span className="flex-1">{m.label}</span>
              <Chevron />
            </Link>
          </li>
        ))}
        <li>
          <form action={logout}>
            <button className="flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left transition hover:bg-black/5">
              <LogoutIcon />
              <span className="flex-1">Log out</span>
            </button>
          </form>
        </li>
      </ul>
    </section>
  )
}

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export function UserIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-7" {...stroke}>
      <circle cx="12" cy="7.5" r="4" />
      <path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1z" />
    </svg>
  )
}
export function TicketIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-7" {...stroke}>
      <path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2a2 2 0 0 0 0-4zM14 6v12" strokeDasharray="0" />
    </svg>
  )
}
export function GridIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-7" {...stroke}>
      <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
    </svg>
  )
}
function LogoutIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-7" {...stroke}>
      <path d="M14.5 6.5A7.5 7.5 0 1 0 14.5 17.5M10 12h11M18 9l3 3-3 3" />
    </svg>
  )
}
function Chevron() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 -rotate-90 text-[var(--muted)]" {...stroke}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}
