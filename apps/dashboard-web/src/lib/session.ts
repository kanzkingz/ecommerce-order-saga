import 'server-only'
import { hasRole } from '@shop/shared'
import type { UserDto } from '@shop/shared'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ApiError, TOKEN_COOKIE, api } from './api'

/** The signed-in admin; anyone else is sent to /login. */
export async function requireAdmin(): Promise<UserDto> {
  if (!(await cookies()).get(TOKEN_COOKIE)) redirect('/login')
  let user: UserDto
  try {
    user = await api<UserDto>('/auth/me')
  } catch (e) {
    // 404: the token belongs to a user that no longer exists (e.g. a reset database)
    if (e instanceof ApiError && (e.status === 401 || e.status === 404)) redirect('/login')
    throw e
  }
  if (!hasRole(user, 'admin')) redirect('/login?error=not-admin')
  return user
}
