'use server'

import { ALL_ROLES, hasRole } from '@shop/shared'
import type { AuthResult, ProductDto, Role, UserDto } from '@shop/shared'
import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

import { ApiError, TOKEN_COOKIE, api } from '@/lib/api'

export type FormState = { error?: string }

const errorOf = (e: unknown) => (e instanceof ApiError ? e.message : 'Something went wrong')

export async function loginAction(_: FormState, form: FormData): Promise<FormState> {
  try {
    const res = await api<AuthResult>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
    })
    if (!hasRole(res.user, 'admin')) return { error: 'This account is not an admin' }
    ;(await cookies()).set(TOKEN_COOKIE, res.accessToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24,
    })
  } catch (e) {
    return { error: errorOf(e) }
  }
  redirect('/')
}

export async function logoutAction() {
  ;(await cookies()).delete(TOKEN_COOKIE)
  redirect('/login')
}

/** Create (no id) or update a product. */
export async function saveProductAction(_: FormState, form: FormData): Promise<FormState> {
  const id = String(form.get('id') || '')
  const body = {
    name: String(form.get('name') ?? ''),
    description: String(form.get('description') ?? ''),
    image: String(form.get('image') ?? '') || '📦',
    price: Number(form.get('price')),
    stock: Number(form.get('stock')),
  }
  try {
    await api<ProductDto>(id ? `/products/${id}` : '/products', {
      method: id ? 'PATCH' : 'POST',
      body: JSON.stringify(body),
    })
  } catch (e) {
    return { error: errorOf(e) }
  }
  revalidatePath('/products')
  redirect('/products')
}

export async function deleteProductAction(id: string): Promise<FormState> {
  try {
    await api(`/products/${id}`, { method: 'DELETE' })
  } catch (e) {
    return { error: errorOf(e) }
  }
  revalidatePath('/products')
  return {}
}

export async function setRolesAction(userId: string, _: FormState, form: FormData): Promise<FormState> {
  const roles = ALL_ROLES.filter((r) => form.get(r) === 'on') as Role[]
  try {
    await api(`/admin/users/${userId}/roles`, { method: 'PATCH', body: JSON.stringify({ roles }) })
  } catch (e) {
    return { error: errorOf(e) }
  }
  revalidatePath('/users')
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
