import { isImageUrl } from '@/lib/format'

/** Emoji or image URL in a soft tile. */
export function ProductImage({ image, name, className = '' }: { image: string; name: string; className?: string }) {
  return (
    <div className={`grid place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-amber-50 to-orange-100 ${className}`}>
      {isImageUrl(image) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={name} className="size-full object-cover" />
      ) : (
        <span aria-hidden>{image || '📦'}</span>
      )}
    </div>
  )
}
