import type { PageQuery } from '@shop/shared'

/** Clamp page/limit coming over the wire. */
export const toPage = ({ page, limit }: PageQuery = {}) => {
  const p = Math.max(1, Math.floor(Number(page) || 1))
  const l = Math.min(100, Math.max(1, Math.floor(Number(limit) || 20)))
  return { page: p, limit: l, skip: (p - 1) * l }
}

export const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
