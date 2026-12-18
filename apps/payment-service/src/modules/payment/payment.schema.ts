import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument } from 'mongoose'
import type { PaymentDto, PaymentStatus } from '@shop/shared'

/** One payment per order (unique orderId): a retried charge never charges twice. */
@Schema({ collection: 'payments', timestamps: true })
export class Payment {
  @Prop({ required: true, unique: true })
  orderId: string

  @Prop({ required: true, index: true })
  userId: string

  @Prop({ required: true, min: 0 })
  amount: number

  @Prop({ type: String, enum: ['SUCCEEDED', 'FAILED'], required: true })
  status: PaymentStatus

  createdAt: Date
}

export type PaymentDocument = HydratedDocument<Payment>
export const PaymentSchema = SchemaFactory.createForClass(Payment)

export const toPaymentDto = (p: PaymentDocument): PaymentDto => ({
  id: p._id.toString(),
  orderId: p.orderId,
  userId: p.userId,
  amount: p.amount,
  status: p.status,
  createdAt: p.createdAt.toISOString(),
})
