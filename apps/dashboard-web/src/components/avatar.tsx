import type { UserDto } from '@shop/shared'

/** Photo if set, otherwise initials on a brand gradient (same idea as the CRUD project). */
export function Avatar({ user, className }: { user: Pick<UserDto, 'name' | 'email' | 'avatar'>; className: string }) {
  if (user.avatar) {
    // eslint-disable-next-line @next/next/no-img-element -- data URL, nothing for next/image to optimize
    return <img src={user.avatar} alt="" className={`shrink-0 rounded-full object-cover ${className}`} />
  }
  const initials = (user.name || user.email)
    .split(/[\s._@-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('')
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-[var(--brand)] to-amber-400 font-semibold text-white ${className}`}
    >
      {initials || '?'}
    </span>
  )
}
