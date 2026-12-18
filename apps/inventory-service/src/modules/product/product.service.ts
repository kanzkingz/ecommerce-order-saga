import { Injectable, Logger, OnModuleInit } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { MAX_CART_LINES, MAX_QTY_PER_LINE, mergeLines } from '@shop/shared'
import type {
  CartLine,
  CreateProductPayload,
  InventoryStats,
  ProductDto,
  ReleasePayload,
  ReservePayload,
  UpdateProductPayload,
} from '@shop/shared'

import { assertObjectId, rpcError } from '../../utils/rpc-error'
import { Product, toProductDto } from './product.schema'
import { seedProducts } from './product.seed'
import { Reservation, ReservationDocument } from './reservation.schema'

@Injectable()
export class ProductService implements OnModuleInit {
  private readonly logger = new Logger(ProductService.name)

  constructor(
    @InjectModel(Product.name) private readonly productModel: Model<Product>,
    @InjectModel(Reservation.name) private readonly reservationModel: Model<Reservation>,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    if (!this.config.getOrThrow('seedProducts')) return
    if ((await this.productModel.estimatedDocumentCount()) > 0) return
    const docs = await this.productModel.insertMany(seedProducts())
    this.logger.log(`Seeded ${docs.length} products`)
  }

  async list(): Promise<ProductDto[]> {
    const products = await this.productModel.find().sort({ createdAt: 1 })
    return products.map(toProductDto)
  }

  async get(productId: string): Promise<ProductDto> {
    assertObjectId(productId, 'product id')
    const product = await this.productModel.findById(productId)
    if (!product) throw rpcError(404, 'Product not found')
    return toProductDto(product)
  }

  /** Snapshots for an order; any unknown id -> 404 naming it. */
  async getMany(productIds: string[]): Promise<ProductDto[]> {
    productIds.forEach((id) => assertObjectId(id, 'product id'))
    const products = await this.productModel.find({ _id: { $in: productIds } })
    const missing = productIds.filter((id) => !products.some((p) => p._id.toString() === id))
    if (missing.length) throw rpcError(404, `Product not found: ${missing[0]}`)
    return products.map(toProductDto)
  }

  async create(payload: CreateProductPayload): Promise<ProductDto> {
    return toProductDto(await this.productModel.create(payload))
  }

  /**
   * Edit a product. A new stock level is applied as a compare-and-set $inc,
   * so a reservation landing at the same moment is never overwritten.
   */
  async update({ productId, stock, ...changes }: UpdateProductPayload): Promise<ProductDto> {
    assertObjectId(productId, 'product id')
    if (stock !== undefined && (!Number.isInteger(stock) || stock < 0)) {
      throw rpcError(400, 'stock must be a whole number, 0 or more')
    }
    const set: Record<string, unknown> = {}
    for (const k of ['name', 'description', 'price', 'image'] as const) {
      if (changes[k] !== undefined) set[k] = changes[k]
    }
    for (let attempt = 0; attempt < 5; attempt++) {
      const current = await this.productModel.findById(productId)
      if (!current) throw rpcError(404, 'Product not found')
      const update: Record<string, unknown> = {}
      if (Object.keys(set).length) update.$set = set
      if (stock !== undefined && stock !== current.stock) update.$inc = { stock: stock - current.stock }
      if (!Object.keys(update).length) return toProductDto(current)
      const updated = await this.productModel.findOneAndUpdate(
        { _id: productId, stock: current.stock },
        update,
        { new: true },
      )
      if (updated) return toProductDto(updated)
    }
    throw rpcError(409, 'Stock is changing too fast, try again')
  }

  /** Refused while an order still holds stock of it. */
  async remove(productId: string): Promise<{ deleted: true }> {
    assertObjectId(productId, 'product id')
    const held = await this.reservationModel.exists({
      status: { $in: ['PENDING', 'RESERVED'] },
      'items.productId': productId,
    })
    if (held) throw rpcError(409, 'An open order holds stock of this product: it can’t be deleted now')
    const res = await this.productModel.deleteOne({ _id: productId })
    if (!res.deletedCount) throw rpcError(404, 'Product not found')
    return { deleted: true }
  }

  async stats(): Promise<InventoryStats> {
    const lowAt = this.config.getOrThrow<number>('lowStockAt')
    const [agg] = await this.productModel.aggregate([
      { $group: { _id: null, products: { $sum: 1 }, units: { $sum: '$stock' } } },
    ])
    const low = await this.productModel.find({ stock: { $lte: lowAt } }).sort({ stock: 1 }).limit(5)
    return {
      products: agg?.products ?? 0,
      unitsInStock: agg?.units ?? 0,
      lowStock: low.map((p) => ({ id: p._id.toString(), name: p.name, stock: p.stock })),
    }
  }

  /* ---------- saga ---------- */

  /**
   * Reserve every line or none. Each line is an atomic check-and-decrement
   * (filter `stock >= qty`), so concurrent orders can never oversell.
   * Idempotent per orderId: a repeated command returns the first outcome.
   */
  async reserve({ orderId, items }: ReservePayload): Promise<{ reserved: true }> {
    if (!orderId) throw rpcError(400, 'orderId is required')
    const lines = mergeLines(items ?? [])
    if (!lines.length || lines.length > MAX_CART_LINES) {
      throw rpcError(400, `An order needs 1 to ${MAX_CART_LINES} products`)
    }
    for (const l of lines) {
      assertObjectId(l.productId, 'product id')
      if (!Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > MAX_QTY_PER_LINE) {
        throw rpcError(400, `quantity must be between 1 and ${MAX_QTY_PER_LINE}`)
      }
    }

    let reservation: ReservationDocument
    try {
      reservation = await this.reservationModel.create({ orderId, items: lines })
    } catch (e: any) {
      if (e?.code !== 11000) throw e
      return this.replayReserve(orderId)
    }

    const taken: CartLine[] = []
    for (const line of lines) {
      const updated = await this.productModel.findOneAndUpdate(
        { _id: line.productId, stock: { $gte: line.quantity } },
        { $inc: { stock: -line.quantity } },
      )
      if (updated) {
        taken.push(line)
        continue
      }
      // roll back what this order already took, then record why it failed
      await this.restock(taken)
      const product = await this.productModel.findById(line.productId)
      const [code, reason] = product
        ? [409, `Out of stock: ${product.name} (only ${product.stock} left)`]
        : [404, 'Product not found']
      reservation.set({ status: 'FAILED', failStatusCode: code, failReason: reason })
      await reservation.save()
      throw rpcError(code, reason)
    }
    reservation.set({ status: 'RESERVED' })
    await reservation.save()
    return { reserved: true }
  }

  private async replayReserve(orderId: string): Promise<{ reserved: true }> {
    const r = await this.reservationModel.findOne({ orderId })
    if (r?.status === 'RESERVED' || r?.status === 'COMMITTED') return { reserved: true }
    if (r?.status === 'FAILED') throw rpcError(r.failStatusCode ?? 409, r.failReason ?? 'Out of stock')
    if (r?.status === 'RELEASED') throw rpcError(409, 'This order’s stock was already released')
    throw rpcError(409, 'Reservation for this order is still in progress')
  }

  /**
   * Compensation: give the order's stock back exactly once.
   * With no reservation yet, a RELEASED tombstone is stored, so a late reserve
   * command for this order (e.g. after a timeout) is refused instead of taking stock.
   */
  async release({ orderId }: ReleasePayload): Promise<{ released: boolean }> {
    if (!orderId) throw rpcError(400, 'orderId is required')
    const r = await this.reservationModel.findOneAndUpdate(
      { orderId, status: 'RESERVED' },
      { $set: { status: 'RELEASED' } },
    )
    if (r) {
      await this.restock(r.items)
      this.logger.log(`Released stock for order ${orderId}`)
      return { released: true }
    }
    try {
      await this.reservationModel.create({ orderId, items: [], status: 'RELEASED' })
      return { released: false }
    } catch (e: any) {
      if (e?.code !== 11000) throw e
    }
    const existing = await this.reservationModel.findOne({ orderId })
    if (existing?.status === 'PENDING') {
      throw rpcError(409, 'Reservation for this order is still in progress')
    }
    // already released, or the reservation failed: nothing to give back
    return { released: false }
  }

  /**
   * The order was paid: its stock is sold, not held. RESERVED -> COMMITTED once,
   * so the product can be deleted and a later release can't give the stock back.
   */
  async commit({ orderId }: ReleasePayload): Promise<{ committed: boolean }> {
    if (!orderId) throw rpcError(400, 'orderId is required')
    const r = await this.reservationModel.findOneAndUpdate(
      { orderId, status: { $in: ['RESERVED', 'COMMITTED'] } },
      { $set: { status: 'COMMITTED' } },
    )
    return { committed: !!r }
  }

  private async restock(lines: CartLine[]) {
    if (!lines.length) return
    await this.productModel.bulkWrite(
      lines.map((l) => ({
        updateOne: { filter: { _id: l.productId }, update: { $inc: { stock: l.quantity } } },
      })),
    )
  }
}
