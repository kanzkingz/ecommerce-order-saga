import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument } from 'mongoose'
import { ORDER_STATUSES } from '@shop/shared'
import type { OrderDto, OrderStatus } from '@shop/shared'

/** Copy of the product at order time: history never calls inventory-service. */
@Schema({ _id: false })
export class OrderItem {
  @Prop({ required: true }) productId: string
  @Prop({ required: true }) name: string
  @Prop({ default: '📦' }) image: string
  @Prop({ required: true, min: 0 }) price: number
  @Prop({ required: true, min: 1 }) quantity: number
}

@Schema({ _id: false })
export class HistoryEntry {
  @Prop({ type: String, enum: ORDER_STATUSES, required: true }) status: OrderStatus
  @Prop({ required: true }) at: Date
  @Prop() note?: string
}

@Schema({ collection: 'orders', timestamps: true })
export class Order {
  @Prop({ required: true, index: true })
  userId: string

  @Prop({ type: [SchemaFactory.createForClass(OrderItem)], required: true })
  items: OrderItem[]

  @Prop({ required: true, min: 0 })
  total: number

  @Prop({ type: String, enum: ORDER_STATUSES, default: 'PENDING' })
  status: OrderStatus

  @Prop()
  cancelReason?: string

  /** false while stock may still be held for a cancelled order: the sweeper retries the release */
  @Prop({ default: false })
  stockReleased: boolean

  /** false until inventory marks a PAID order's stock as sold: the sweeper retries */
  @Prop({ default: false })
  stockCommitted: boolean

  @Prop()
  paymentId?: string

  @Prop({ type: [SchemaFactory.createForClass(HistoryEntry)], default: [] })
  history: HistoryEntry[]

  createdAt: Date
  updatedAt: Date
}

export type OrderDocument = HydratedDocument<Order>
export const OrderSchema = SchemaFactory.createForClass(Order)
OrderSchema.index({ userId: 1, createdAt: -1 })
OrderSchema.index({ status: 1, updatedAt: 1 })

export const toOrderDto = (o: OrderDocument): OrderDto => ({
  id: o._id.toString(),
  userId: o.userId,
  items: o.items.map((i) => ({
    productId: i.productId,
    name: i.name,
    image: i.image,
    price: i.price,
    quantity: i.quantity,
  })),
  total: o.total,
  status: o.status,
  cancelReason: o.cancelReason || undefined,
  stockReleased: o.stockReleased,
  history: o.history.map((h) => ({ status: h.status, at: h.at.toISOString(), note: h.note })),
  createdAt: o.createdAt.toISOString(),
  updatedAt: o.updatedAt.toISOString(),
})
