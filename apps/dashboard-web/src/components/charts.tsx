/** Dependency-free SVG/CSS charts. */

export function BarChart({
  data,
  format = String,
}: {
  data: { label: string; value: number }[]
  format?: (n: number) => string
}) {
  const max = Math.max(1, ...data.map((d) => d.value))
  return (
    <div className="flex h-48 gap-1">
      {data.map((d, i) => (
        <div key={d.label} className="group flex min-w-0 flex-1 flex-col items-center gap-1">
          <span className="h-4 truncate text-[10px] text-[var(--muted)] opacity-0 group-hover:opacity-100">
            {format(d.value)}
          </span>
          {/* bar area: fixed height so % heights resolve */}
          <div className="flex w-full flex-1 items-end">
            <div
              title={`${d.label}: ${format(d.value)}`}
              className="w-full rounded-t-md bg-[var(--brand)]/80 transition group-hover:bg-[var(--brand)]"
              style={{ height: `${Math.max(2, (d.value / max) * 100)}%` }}
            />
          </div>
          {/* every other label (and always the last) so they never overlap */}
          <span className="h-4 text-[10px] whitespace-nowrap text-[var(--muted)]">
            {i % 2 === (data.length - 1) % 2 ? d.label : ''}
          </span>
        </div>
      ))}
    </div>
  )
}

/** One horizontal stacked bar with a legend. */
export function StackedBar({ parts }: { parts: { label: string; value: number; color: string }[] }) {
  const total = parts.reduce((n, p) => n + p.value, 0)
  return (
    <div className="space-y-3">
      <div className="flex h-3 overflow-hidden rounded-full bg-black/5">
        {total > 0 &&
          parts.map((p) => (
            <div key={p.label} className={p.color} style={{ width: `${(p.value / total) * 100}%` }} title={`${p.label}: ${p.value}`} />
          ))}
      </div>
      <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {parts.map((p) => (
          <li key={p.label} className="flex items-center gap-2">
            <span className={`size-2.5 rounded-full ${p.color}`} />
            {p.label} <span className="font-semibold">{p.value}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Progress({ value, max }: { value: number; max: number }) {
  const pct = max ? Math.round((value / max) * 100) : 0
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-28 overflow-hidden rounded-full bg-black/5">
        <div className={`h-full ${pct >= 100 ? 'bg-zinc-500' : 'bg-[var(--brand)]'}`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs text-[var(--muted)]">{pct}%</span>
    </div>
  )
}
