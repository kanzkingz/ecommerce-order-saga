import { Order, OrderSchema } from './modules/order/order.schema'

export const mongooseModels = [{ name: Order.name, schema: OrderSchema }]
