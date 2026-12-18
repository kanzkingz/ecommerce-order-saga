'use client'

import type { UserDto } from '@shop/shared'
import { useRouter } from 'next/navigation'
import { type ChangeEvent, type FormEvent, type ReactNode, useRef, useState } from 'react'

import { updateProfileAction } from '@/app/actions'
import { Avatar } from './avatar'
import { card } from './profile-styles'

const KEYS = ['name', 'email', 'mobile', 'location', 'avatar'] as const
type Fields = Record<(typeof KEYS)[number], string>

/** Right card: edit in place, Save sends only what changed (layout from the CRUD project's ProfileCard). */
export function ProfileCard({ user }: { user: UserDto }) {
  const router = useRouter()
  const initial = Object.fromEntries(KEYS.map((k) => [k, user[k] ?? ''])) as Fields
  const [form, setForm] = useState<Fields>(initial)
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved'>('idle')
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const changed = KEYS.filter((k) => form[k] !== initial[k])

  const set = (k: keyof Fields) => (e: ChangeEvent<HTMLInputElement>) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setStatus('idle')
  }

  async function pickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const avatar = await resizeImage(file, 160)
      setForm((f) => ({ ...f, avatar }))
      setError('')
      setStatus('idle')
    } catch {
      setError("Couldn't read that image")
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!changed.length) return
    setStatus('saving')
    setError('')
    const body = Object.fromEntries(changed.map((k) => [k, form[k].trim()]))
    const res = await updateProfileAction(body)
    if (res.error) {
      setStatus('idle')
      setError(res.error)
      return
    }
    setStatus('saved')
    router.refresh() // new baseline + header avatar
  }

  const preview = { ...user, ...form }

  return (
    <form onSubmit={onSubmit} className={`${card} p-6 sm:p-10`}>
      <div className="flex items-start gap-5 border-b border-[var(--line)] pb-6">
        <div className="relative shrink-0">
          <Avatar user={{ ...preview, avatar: form.avatar || undefined }} className="size-24 text-3xl" />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            aria-label="Change photo"
            title="Change photo"
            className="absolute right-0 bottom-0 grid size-8 place-items-center rounded-full bg-[var(--brand)] text-white shadow-md ring-2 ring-[var(--card)] transition hover:scale-110"
          >
            <PencilIcon />
          </button>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pickPhoto} />
        </div>
        <div className="min-w-0 flex-1 pt-4">
          <p className="truncate text-xl">{preview.name || '—'}</p>
          <p className="truncate text-[var(--muted)]">{preview.email}</p>
          {form.avatar && (
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, avatar: '' }))}
              className="mt-1 text-xs text-[var(--muted)] hover:text-red-600"
            >
              Remove photo
            </button>
          )}
        </div>
      </div>

      <div className="divide-y divide-[var(--line)]">
        <Row label="Name">
          <input value={form.name} onChange={set('name')} placeholder="Your name" required maxLength={60} autoComplete="name" className={inputCls} />
        </Row>
        <Row label="Email">
          <input type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" required autoComplete="email" className={inputCls} />
        </Row>
        <Row label="Mobile">
          <input
            type="tel"
            value={form.mobile}
            onChange={set('mobile')}
            placeholder="+66 81 234 5678"
            pattern="\+?[0-9 ()\-]{6,20}"
            autoComplete="tel"
            className={inputCls}
          />
        </Row>
        <Row label="Location">
          <input value={form.location} onChange={set('location')} placeholder="Bangkok, Thailand" maxLength={100} autoComplete="address-level2" className={inputCls} />
        </Row>
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="mt-8 flex items-center gap-4">
        <button
          type="submit"
          disabled={!changed.length || status === 'saving'}
          className="rounded-xl bg-[var(--brand)] px-6 py-2.5 font-medium text-white transition hover:brightness-110 disabled:opacity-40"
        >
          {status === 'saving' ? 'Saving…' : 'Save'}
        </button>
        {status === 'saved' && !changed.length && <span className="text-sm text-emerald-600">✓ Saved</span>}
        {user.createdAt && (
          <span className="ml-auto text-xs text-[var(--muted)]">
            Member since {new Date(user.createdAt).toLocaleDateString('en-GB', { dateStyle: 'medium' })}
          </span>
        )}
      </div>
    </form>
  )
}

const inputCls =
  'w-full min-w-0 rounded-md bg-transparent px-2 py-1 text-right text-[var(--muted)] outline-none placeholder:text-[var(--muted)]/60 focus:bg-black/5 focus:text-[var(--ink)] focus:ring-2 focus:ring-[var(--brand)]/40 invalid:text-red-600'

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex items-center gap-6 py-6">
      <span className="shrink-0 text-lg">{label}</span>
      <span className="flex-1">{children}</span>
    </label>
  )
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />
    </svg>
  )
}

/** Center-crops and scales an image file to a square JPEG data URL. */
function resizeImage(file: File, size: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      const s = Math.min(img.width, img.height)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = size
      canvas.getContext('2d')!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size)
      URL.revokeObjectURL(url)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('bad image'))
    }
    img.src = url
  })
}
