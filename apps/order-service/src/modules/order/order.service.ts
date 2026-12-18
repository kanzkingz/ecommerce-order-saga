import { Injectable, Logger } from '@nestjs/common'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import {
  MAX_CART_LINES,
  MAX_QTY_PER_LINE,
  ORDER_EVENTS,
  ORDER_STATUSES,
  mergeLines,
} from '@shop/shared'
import type {
  CreateOrderPayload,
  ListOrdersQuery,
  OrderDto,
  OrderStats,
  OrderStatus,
  Paginated,
  PayOrderPayload,
} from '@shop/shared'

import { toPage } from '../../utils/pagination'
import { assertObjectId, rpcError, rpcInfo } from '../../utils/rpc-error'
import { Order, OrderDocument, toOrderDto } from './order.schema'
import { SagaClients } from './saga.clients'

/**
 * Saga orchestrator.
 *
 *   PENDING --reserve ok--> STOCK_RESERVED --pay ok--> PAID
 *      |                         |
 *      +--out of stock--> CANCELLED <--pay failed / timeout-- (+ release stock)
 *
 * Every transition is a guarded findOneAndUpdate on the expected status,
 * so concurrent calls (double click, sweeper) can only move an order once.
 */
@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name)

  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
    private readonly saga: SagaClients,
  ) {}

  /** Saga steps 1-2: create PENDING, reserve stock, end STOCK_RESERVED or CANCELLED. */
  async create({ userId, items }: CreateOrderPayload): Promise<OrderDto> {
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

    // current name/price snapshot (404 for a product that no longer exists)
    const products = await this.saga.getProducts(lines.map((l) => l.productId))
    const orderItems = lines.map((l) => {
      const p = products.find((x) => x.id === l.productId)!
      return { productId: p.id, name: p.name, image: p.image, price: p.price, quantity: l.quantity }
    })
    const total = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0)

    const order = await this.orderModel.create({
      userId,
      items: orderItems,
      total,
      history: [{ status: 'PENDING', at: new Date(), note: 'Order placed' }],
    })
    const orderId = order._id.toString()
    this.emit(ORDER_EVENTS.CREATED, order)

    try {
      await this.saga.reserve(orderId, lines)
    } catch (err) {
      const { statusCode, message } = rpcInfo(err)
      // 4xx: inventory rolled back itself, nothing is held. 5xx/timeout: unknown, release to be sure.
      const businessFailure = statusCode < 500
      const cancelled = await this.transition(orderId, 'PENDING', 'CANCELLED', message, {
        cancelReason: businessFailure ? message : 'Inventory unavailable, please try again',
        stockReleased: businessFailure,
      })
      if (cancelled) {
        this.emit(ORDER_EVENTS.CANCELLED, cancelled)
        if (!businessFailure) await this.compensate(cancelled)
      }
      throw err
    }

    const reserved = await this.transition(orderId, 'PENDING', 'STOCK_RESERVED', 'Stock reserved')
    if (!reserved) {
      // the sweeper cancelled it while we waited: give the stock back
      const current = await this.orderModel.findById(orderId)
      if (current) await this.compensate(current)
      throw rpcError(409, 'Order was cancelled while reserving stock')
    }
    return toOrderDto(reserved)
  }

  /** Saga step 3: charge, then PAID, or CANCELLED + compensating stock release. */
  async pay({ userId, orderId, success }: PayOrderPayload): Promise<OrderDto> {
    assertObjectId(orderId, 'order id')
    const order = await this.orderModel.findOne({ _id: orderId, userId })
    if (!order) throw rpcError(404, 'Order not found')
    if (order.status !== 'STOCK_RESERVED') throw rpcError(409, `Order is already ${order.status}`)

    // idempotent in payment-service: a retry/double click returns the same payment
    const payment = await this.saga.charge({ orderId, userId, amount: order.total, success: !!success })
    return this.applyPayment(order, payment.status === 'SUCCEEDED', payment.id)
  }

  /** Move a STOCK_RESERVED order according to a payment result (also used by the sweeper). */
  async applyPayment(order: OrderDocument, succeeded: boolean, paymentId: string): Promise<OrderDto> {
    const orderId = order._id.toString()
    if (succeeded) {
      const paid = await this.transition(orderId, 'STOCK_RESERVED', 'PAID', 'Payment succeeded', { paymentId })
      if (!paid) return this.alreadyMoved(orderId)
      this.emit(ORDER_EVENTS.PAID, paid)
      return toOrderDto(await this.commitStock(paid))
    }
    const cancelled = await this.transition(orderId, 'STOCK_RESERVED', 'CANCELLED', 'Payment failed', {
      cancelReason: 'Payment failed',
      paymentId,
    })
    if (!cancelled) return this.alreadyMoved(orderId)
    this.emit(ORDER_EVENTS.CANCELLED, cancelled)
    return toOrderDto(await this.compensate(cancelled))
  }

  /**
   * Tell inventory the held stock is sold. Safe to repeat. On failure
   * stockCommitted stays false and the sweeper retries later.
   */
  async commitStock(order: OrderDocument): Promise<OrderDocument> {
    const orderId = order._id.toString()
    try {
      await this.saga.commit(orderId)
      const updated = await this.orderModel.findOneAndUpdate(
        { _id: orderId, stockCommitted: { $ne: true } },
        { $set: { stockCommitted: true } },
        { new: true },
      )
      return updated ?? order
    } catch (err) {
      this.logger.warn(`order ${orderId}: stock commit failed, sweeper will retry: ${rpcInfo(err).message}`)
      return order
    }
  }

  /**
   * Compensating transaction: return the order's stock. Safe to repeat
   * (inventory releases a reservation once). On failure stockReleased stays
   * false and the sweeper retries later.
   */
  async compensate(order: OrderDocument): Promise<OrderDocument> {
    const orderId = order._id.toString()
    try {
      const { released } = await this.saga.release(orderId)
      const updated = await this.orderModel.findOneAndUpdate(
        { _id: orderId, stockReleased: false },
        {
          $set: { stockReleased: true },
          $push: {
            history: {
              status: order.status,
              at: new Date(),
              note: released ? 'Stock returned to inventory' : 'No stock was held',
            },
          },
        },
        { new: true },
      )
      return updated ?? order
    } catch (err) {
      this.logger.warn(`release for order ${orderId} failed, will retry: ${rpcInfo(err).message}`)
      return order
    }
  }

  async listMine(userId: string): Promise<OrderDto[]> {
    const orders = await this.orderModel.find({ userId }).sort({ createdAt: -1 }).limit(100)
    return orders.map(toOrderDto)
  }

  /** userId given = only that user's order (customer); omitted = any order (admin). */
  async get(orderId: string, userId?: string): Promise<OrderDto> {
    assertObjectId(orderId, 'order id')
    const order = await this.orderModel.findOne(userId ? { _id: orderId, userId } : { _id: orderId })
    if (!order) throw rpcError(404, 'Order not found')
    return toOrderDto(order)
  }

  /* ---------- admin ---------- */

  async listAll(query: ListOrdersQuery): Promise<Paginated<OrderDto>> {
    const { page, limit, skip } = toPage(query)
    const filter: Record<string, unknown> = {}
    if (query.status) {
      if (!ORDER_STATUSES.includes(query.status)) throw rpcError(400, 'Invalid status')
      filter.status = query.status
    }
    const [items, total] = await Promise.all([
      this.orderModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      this.orderModel.countDocuments(filter),
    ])
    return { items: items.map(toOrderDto), total, page, limit }
  }

  async stats(): Promise<OrderStats> {
    const DAYS = 14
    const tz = 'Asia/Bangkok'
    const since = new Date(Date.now() - DAYS * 86_400_000)
    const [agg] = await this.orderModel.aggregate([
      {
        $facet: {
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 }, revenue: { $sum: '$total' } } }],
          daily: [
            { $match: { createdAt: { $gte: since } } },
            {
              $group: {
                _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d', timezone: tz } },
                orders: { $sum: 1 },
                revenue: { $sum: { $cond: [{ $eq: ['$status', 'PAID'] }, '$total', 0] } },
              },
            },
          ],
          topProducts: [
            { $match: { status: 'PAID' } },
            { $unwind: '$items' },
            {
              $group: {
                _id: '$items.productId',
                name: { $last: '$items.name' },
                units: { $sum: '$items.quantity' },
                revenue: { $sum: { $multiply: ['$items.price', '$items.quantity'] } },
              },
            },
            { $sort: { units: -1 } },
            { $limit: 8 },
          ],
        },
      },
    ])

    const byStatus = Object.fromEntries(
      ORDER_STATUSES.map((st) => {
        const row = agg.byStatus.find((r: any) => r._id === st)
        return [st, { count: row?.count ?? 0, revenue: row?.revenue ?? 0 }]
      }),
    ) as OrderStats['byStatus']

    const fmt = new Intl.DateTimeFormat('en-CA', { timeZone: tz })
    const daily = Array.from({ length: DAYS }, (_, i) => {
      const date = fmt.format(new Date(Date.now() - (DAYS - 1 - i) * 86_400_000))
      const row = agg.daily.find((r: any) => r._id === date)
      return { date, orders: row?.orders ?? 0, revenue: row?.revenue ?? 0 }
    })

    const topProducts = agg.topProducts.map((r: any) => ({
      productId: r._id,
      name: r.name,
      units: r.units,
      revenue: r.revenue,
    }))
    return { byStatus, daily, topProducts }
  }

  /* ---------- helpers ---------- */

  /** Guarded state change + timeline entry; null if the order was not in `from`. */
  transition(
    orderId: string,
    from: OrderStatus,
    to: OrderStatus,
    note: string,
    set: Record<string, unknown> = {},
  ): Promise<OrderDocument | null> {
    return this.orderModel.findOneAndUpdate(
      { _id: orderId, status: from },
      { $set: { status: to, ...set }, $push: { history: { status: to, at: new Date(), note } } },
      { new: true },
    )
  }

  private async alreadyMoved(orderId: string): Promise<never> {
    const current = await this.orderModel.findById(orderId)
    throw rpcError(409, `Order is already ${current?.status ?? 'gone'}`)
  }

  private emit(pattern: (typeof ORDER_EVENTS)[keyof typeof ORDER_EVENTS], o: OrderDocument, note?: string) {
    this.saga.emit(pattern, {
      orderId: o._id.toString(),
      userId: o.userId,
      status: o.status,
      total: o.total,
      note: note ?? o.cancelReason,
    })
  }
}
