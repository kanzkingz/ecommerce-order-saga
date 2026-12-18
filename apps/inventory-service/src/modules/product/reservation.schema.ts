import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument } from 'mongoose'

export type ReservationStatus = 'PENDING' | 'RESERVED' | 'COMMITTED' | 'RELEASED' | 'FAILED'

@Schema({ _id: false })
export class ReservedLine {
  @Prop({ required: true }) productId: string
  @Prop({ required: true, min: 1 }) quantity: number
}

/**
 * One per order (unique orderId): makes reserve/release idempotent.
 * A repeated reserve returns the stored outcome; release only flips RESERVED -> RELEASED once.
 */
@Schema({ collection: 'reservations', timestamps: true })
export class Reservation {
  @Prop({ required: true, unique: true })
  orderId: string

  @Prop({ type: [SchemaFactory.createForClass(ReservedLine)], default: [] })
  items: ReservedLine[]

  @Prop({ type: String, enum: ['PENDING', 'RESERVED', 'COMMITTED', 'RELEASED', 'FAILED'], default: 'PENDING' })
  status: ReservationStatus

  @Prop()
  failStatusCode?: number

  @Prop()
  failReason?: string
}

export type ReservationDocument = HydratedDocument<Reservation>
export const ReservationSchema = SchemaFactory.createForClass(Reservation)
ReservationSchema.index({ status: 1, 'items.productId': 1 })
