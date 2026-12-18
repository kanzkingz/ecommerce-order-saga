import { Controller } from '@nestjs/common'
import { EventPattern, Payload } from '@nestjs/microservices'
import { ORDER_EVENTS } from '@shop/shared'
import type { OrderEvent } from '@shop/shared'

import { NotifyService } from './notify.service'

@Controller()
export class NotifyMicroservice {
  constructor(private readonly notifyService: NotifyService) {}

  @EventPattern(ORDER_EVENTS.CREATED)
  onCreated(@Payload() event: OrderEvent) {
    return this.notifyService.notify(ORDER_EVENTS.CREATED, event)
  }

  @EventPattern(ORDER_EVENTS.PAID)
  onPaid(@Payload() event: OrderEvent) {
    return this.notifyService.notify(ORDER_EVENTS.PAID, event)
  }

  @EventPattern(ORDER_EVENTS.CANCELLED)
  onCancelled(@Payload() event: OrderEvent) {
    return this.notifyService.notify(ORDER_EVENTS.CANCELLED, event)
  }
}
