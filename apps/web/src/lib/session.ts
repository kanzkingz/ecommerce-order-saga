import 'server-only'
import type { UserDto } from '@shop/shared'
import { cookies } from 'next/headers'

import { ApiError, TOKEN_COOKIE, api } from './api'

/** Current user, or null when signed out / token expired. */
export async function getUser(): Promise<UserDto | null> {
  if (!(await cookies()).get(TOKEN_COOKIE)) return null
  try {
    return await api<UserDto>('/auth/me')
  } catch (e) {
    // 404: the token belongs to a user that no longer exists (e.g. a reset database)
    if (e instanceof ApiError && (e.status === 401 || e.status === 404)) return null
    throw e
  }
}
