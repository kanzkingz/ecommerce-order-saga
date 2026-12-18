import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'
import { ORDERS } from '@shop/shared'
import type { CreateOrderPayload, ListOrdersQuery, PayOrderPayload } from '@shop/shared'

import { OrderService } from './order.service'

@Controller()
export class OrderMicroservice {
  constructor(private readonly orderService: OrderService) {}

  @MessagePattern(ORDERS.CREATE)
  create(@Payload() payload: CreateOrderPayload) {
    return this.orderService.create(payload)
  }

  @MessagePattern(ORDERS.PAY)
  pay(@Payload() payload: PayOrderPayload) {
    return this.orderService.pay(payload)
  }

  @MessagePattern(ORDERS.LIST_MINE)
  listMine(@Payload() payload: { userId: string }) {
    return this.orderService.listMine(payload.userId)
  }

  @MessagePattern(ORDERS.GET)
  get(@Payload() payload: { userId?: string; orderId: string }) {
    return this.orderService.get(payload.orderId, payload.userId)
  }

  @MessagePattern(ORDERS.LIST_ALL)
  listAll(@Payload() query: ListOrdersQuery) {
    return this.orderService.listAll(query)
  }

  @MessagePattern(ORDERS.STATS)
  stats() {
    return this.orderService.stats()
  }
}
