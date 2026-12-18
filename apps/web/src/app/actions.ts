'use server'

import type { AuthResult, CartLine, OrderDto, UserDto } from '@shop/shared'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ApiError, TOKEN_COOKIE, api } from '@/lib/api'

export type FormState = { error?: string }

const errorOf = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong')

async function saveToken(token: string) {
  ;(await cookies()).set(TOKEN_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24,
  })
}

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    const res = await api<AuthResult>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
    })
    await saveToken(res.accessToken)
  } catch (e) {
    return { error: errorOf(e) }
  }
  redirect(String(form.get('next') || '/'))
}

export async function registerAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    const res = await api<AuthResult>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: form.get('name'),
        email: form.get('email'),
        password: form.get('password'),
      }),
    })
    await saveToken(res.accessToken)
  } catch (e) {
    return { error: errorOf(e) }
  }
  redirect(String(form.get('next') || '/'))
}

export async function logoutAction() {
  ;(await cookies()).delete(TOKEN_COOKIE)
  redirect('/')
}

export type CheckoutResult = { orderId?: string; error?: string; login?: boolean }

/**
 * Starts the saga. 201 -> STOCK_RESERVED (go pay). 409 -> the order was saved as
 * CANCELLED (out of stock): show why; it is listed in My orders.
 */
export async function checkoutAction(items: CartLine[]): Promise<CheckoutResult> {
  if (!(await cookies()).get(TOKEN_COOKIE)) return { login: true }
  try {
    const order = await api<OrderDto>('/orders', { method: 'POST', body: JSON.stringify({ items }) })
    revalidatePath('/')
    return { orderId: order.id }
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) return { login: true }
    return { error: errorOf(e) }
  }
}

/** Simulated payment: success -> PAID, failure -> CANCELLED and the stock goes back. */
export async function payAction(orderId: string, success: boolean): Promise<FormState> {
  try {
    await api<OrderDto>(`/orders/${orderId}/pay`, { method: 'POST', body: JSON.stringify({ success }) })
  } catch (e) {
    return { error: errorOf(e) }
  }
  revalidatePath(`/orders/${orderId}`)
  revalidatePath('/orders')
  return {}
}

/** PATCH /auth/me with only the changed fields. */
export async function updateProfileAction(body: Record<string, string>): Promise<{ user?: UserDto; error?: string }> {
  try {
    const user = await api<UserDto>('/auth/me', { method: 'PATCH', body: JSON.stringify(body) })
    revalidatePath('/', 'layout')
    return { user }
  } catch (e) {
    return { error: errorOf(e) }
  }
}
