import 'server-only'
import { cookies } from 'next/headers'

export const TOKEN_COOKIE = 'dash_token' // cookies ignore ports: must differ from web's 'token'
const API_URL = process.env.API_URL || 'http://localhost:4000/api'

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

/** Server-side fetch to the API Gateway; forwards the JWT from the HTTP-only cookie. */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = (await cookies()).get(TOKEN_COOKIE)?.value
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      cache: 'no-store',
      headers: {
        'content-type': 'application/json',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    })
  } catch {
    throw new ApiError(503, 'API Gateway is not reachable')
  }
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message
    throw new ApiError(res.status, msg || res.statusText)
  }
  return body as T
}
