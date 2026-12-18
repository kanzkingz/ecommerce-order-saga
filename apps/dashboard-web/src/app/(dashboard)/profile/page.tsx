import type { Metadata } from 'next'

import { logoutAction } from '@/app/actions'
import { ProfileCard } from '@/components/profile-card'
import { GridIcon, ProfileMenu, UserIcon } from '@/components/profile-menu'
import { requireAdmin } from '@/lib/session'

export const metadata: Metadata = { title: 'My profile · Admin' }

/** Same two-column layout as web's /profile (and the CRUD project's profile pages). */
export default async function ProfilePage() {
  const admin = await requireAdmin()
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,9fr)]">
      <ProfileMenu
        user={admin}
        logout={logoutAction}
        items={[
          { href: '/profile', label: 'My profile', icon: <UserIcon />, active: true },
          { href: '/', label: 'Overview', icon: <GridIcon /> },
        ]}
      />
      <ProfileCard user={admin} />
    </div>
  )
}
