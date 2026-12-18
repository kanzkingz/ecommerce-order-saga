export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Bangkok',
  })

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    timeZone: 'Asia/Bangkok',
  })

export const formatPrice = (thb: number) => `฿${thb.toLocaleString('en-US', { maximumFractionDigits: 2 })}`

export const formatNumber = (n: number) => n.toLocaleString('en-US')

export const isImageUrl = (s: string) => /^https?:\/\//.test(s)
