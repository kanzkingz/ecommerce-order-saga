import Link from 'next/link'

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="text-sm text-[var(--muted)]">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-[var(--line)] bg-[var(--card)] p-5 ${className}`}>{children}</section>
}

export function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card>
      <p className="text-sm text-[var(--muted)]">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-[var(--muted)]">{hint}</p>}
    </Card>
  )
}

export function ButtonLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="rounded-lg bg-[var(--brand)] px-4 py-2 text-sm font-semibold text-[var(--brand-ink)]">
      {children}
    </Link>
  )
}

/** Prev / next links that keep the other query params. */
export function Pagination({
  page,
  limit,
  total,
  params,
}: {
  page: number
  limit: number
  total: number
  params: Record<string, string | undefined>
}) {
  const pages = Math.max(1, Math.ceil(total / limit))
  const href = (p: number) => {
    const q = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v)
    q.set('page', String(p))
    return `?${q}`
  }
  const btn = 'rounded-lg border border-[var(--line)] bg-white px-3 py-1.5'
  return (
    <div className="flex items-center justify-between text-sm text-[var(--muted)]">
      <span>
        {total} result{total === 1 ? '' : 's'} · page {page} of {pages}
      </span>
      <div className="flex gap-2">
        {page > 1 ? <Link className={btn} href={href(page - 1)}>← Prev</Link> : <span className={`${btn} opacity-40`}>← Prev</span>}
        {page < pages ? <Link className={btn} href={href(page + 1)}>Next →</Link> : <span className={`${btn} opacity-40`}>Next →</span>}
      </div>
    </div>
  )
}

export const th = 'px-4 py-3 text-left text-xs font-semibold tracking-wide text-[var(--muted)] uppercase'
export const td = 'px-4 py-3 align-middle'
