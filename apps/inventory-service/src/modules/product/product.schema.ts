import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose'
import { HydratedDocument } from 'mongoose'
import type { ProductDto } from '@shop/shared'

@Schema({ collection: 'products', timestamps: true })
export class Product {
  @Prop({ required: true, trim: true })
  name: string

  @Prop({ default: '' })
  description: string

  @Prop({ required: true, min: 0 })
  price: number

  // never below 0: reservations use a conditional atomic $inc
  @Prop({ required: true, min: 0 })
  stock: number

  @Prop({ default: '📦' })
  image: string

  createdAt: Date
}

export type ProductDocument = HydratedDocument<Product>
export const ProductSchema = SchemaFactory.createForClass(Product)

export const toProductDto = (p: ProductDocument): ProductDto => ({
  id: p._id.toString(),
  name: p.name,
  description: p.description,
  price: p.price,
  stock: p.stock,
  image: p.image,
  createdAt: p.createdAt.toISOString(),
})
