import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { logoutAction } from '@/app/actions'
import { ProfileCard } from '@/components/profile-card'
import { ProfileMenu, BagIcon, UserIcon } from '@/components/profile-menu'
import { getUser } from '@/lib/session'

export const metadata: Metadata = { title: 'My profile · Saga Shop' }

export default async function ProfilePage() {
  const user = await getUser()
  if (!user) redirect('/login?next=/profile')
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,9fr)]">
      <ProfileMenu
        user={user}
        logout={logoutAction}
        items={[
          { href: '/profile', label: 'My profile', icon: <UserIcon />, active: true },
          { href: '/orders', label: 'My orders', icon: <BagIcon /> },
        ]}
      />
      {/* after a save, router.refresh() hands in the new user: it becomes the baseline */}
      <ProfileCard user={user} />
    </div>
  )
}
