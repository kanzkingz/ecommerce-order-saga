import { Injectable, Logger } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import type { ChargePayload, PaymentDto } from '@shop/shared'

import { rpcError } from '../../utils/rpc-error'
import { Payment, toPaymentDto } from './payment.schema'

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name)

  constructor(@InjectModel(Payment.name) private readonly paymentModel: Model<Payment>) {}

  /**
   * Simulated charge: the caller picks the outcome. Idempotent per orderId:
   * a second charge for the same order returns the first payment unchanged.
   */
  async charge({ orderId, userId, amount, success }: ChargePayload): Promise<PaymentDto> {
    if (!orderId || !userId) throw rpcError(400, 'orderId and userId are required')
    if (typeof amount !== 'number' || amount < 0) throw rpcError(400, 'amount must be 0 or more')
    try {
      const payment = await this.paymentModel.create({
        orderId,
        userId,
        amount,
        status: success ? 'SUCCEEDED' : 'FAILED',
      })
      this.logger.log(`Order ${orderId}: ${payment.status} ฿${amount}`)
      return toPaymentDto(payment)
    } catch (e: any) {
      if (e?.code !== 11000) throw e
      const existing = await this.paymentModel.findOne({ orderId })
      if (!existing) throw e
      return toPaymentDto(existing)
    }
  }

  async getByOrder(orderId: string): Promise<PaymentDto> {
    const payment = await this.paymentModel.findOne({ orderId })
    if (!payment) throw rpcError(404, 'Payment not found')
    return toPaymentDto(payment)
  }
}
