import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'
import { PAYMENTS } from '@shop/shared'
import type { ChargePayload } from '@shop/shared'

import { PaymentService } from './payment.service'

@Controller()
export class PaymentMicroservice {
  constructor(private readonly paymentService: PaymentService) {}

  /** Saga step 3 (command from order-service). */
  @MessagePattern(PAYMENTS.CHARGE)
  charge(@Payload() payload: ChargePayload) {
    return this.paymentService.charge(payload)
  }

  @MessagePattern(PAYMENTS.GET_BY_ORDER)
  getByOrder(@Payload() payload: { orderId: string }) {
    return this.paymentService.getByOrder(payload.orderId)
  }
}
