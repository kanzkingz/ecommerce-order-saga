import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import type { OrderEvent } from '@shop/shared'

/** The "Notify" half of Order & Notify: runs async, off the request path. */
@Injectable()
export class NotifyService {
  private readonly logger = new Logger('Notify')

  constructor(private readonly config: ConfigService) {}

  async notify(type: string, event: OrderEvent) {
    this.logger.log(
      `[${type}] order ${event.orderId}: ${event.status} ฿${event.total}${event.note ? ` (${event.note})` : ''} (user ${event.userId})`,
    )
    const url = this.config.getOrThrow<string>('notifyWebhookUrl')
    if (!url) return
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type, ...event, at: new Date().toISOString() }),
        signal: AbortSignal.timeout(5000),
      })
      if (!res.ok) this.logger.warn(`webhook responded ${res.status}`)
    } catch (err: any) {
      // a broken webhook must never affect orders
      this.logger.warn(`webhook failed: ${err?.message}`)
    }
  }
}
