import { Product, ProductSchema } from './modules/product/product.schema'
import { Reservation, ReservationSchema } from './modules/product/reservation.schema'

export const mongooseModels = [
  { name: Product.name, schema: ProductSchema },
  { name: Reservation.name, schema: ReservationSchema },
]
