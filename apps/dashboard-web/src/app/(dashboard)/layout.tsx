import Link from 'next/link'

import { logoutAction } from '@/app/actions'
import { Avatar } from '@/components/avatar'
import { Sidebar } from '@/components/sidebar'
import { requireAdmin } from '@/lib/session'

export const dynamic = 'force-dynamic'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin()
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <Sidebar logout={logoutAction} />
      <main className="min-w-0 flex-1 space-y-6 px-4 py-6 md:px-8">
        <div className="flex justify-end">
          <Link
            href="/profile"
            className="flex items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm text-[var(--muted)] hover:bg-black/5"
          >
            <Avatar user={admin} className="size-8 text-xs" />
            <span>
              <span className="font-medium text-[var(--ink)]">{admin.name}</span> ({admin.email})
            </span>
          </Link>
        </div>
        {children}
      </main>
    </div>
  )
}
