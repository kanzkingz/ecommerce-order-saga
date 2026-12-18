import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="space-y-3 text-center">
      <h1 className="text-2xl font-bold">Not found</h1>
      <Link href="/" className="text-[var(--brand)] underline">
        Back to the shop
      </Link>
    </div>
  )
}
