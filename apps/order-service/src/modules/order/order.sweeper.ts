import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { InjectModel } from '@nestjs/mongoose'
import { Model } from 'mongoose'
import { ORDER_EVENTS } from '@shop/shared'

import { rpcInfo } from '../../utils/rpc-error'
import { Order } from './order.schema'
import { OrderService } from './order.service'
import { SagaClients } from './saga.clients'

/** Orders that stay PENDING this long were interrupted (crash between create and reserve). */
const STUCK_PENDING_MS = 60_000
/** Wait this long before retrying a release (longer than the RabbitMQ message TTL). */
const RELEASE_RETRY_AFTER_MS = 10_000
const BATCH = 50

/**
 * Keeps the saga from leaving stock held forever:
 *  - unpaid STOCK_RESERVED orders past the payment timeout -> CANCELLED + release
 *    (unless payment-service already has a payment for them: then that result is applied)
 *  - CANCELLED orders whose release failed (stockReleased: false) -> retry release
 *  - PENDING orders stuck after a crash -> CANCELLED + release
 *  - PAID orders whose commit failed (stockCommitted not true) -> retry commit
 */
@Injectable()
export class OrderSweeper implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger('Sweeper')
  private timer?: NodeJS.Timeout
  private running = false

  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
    private readonly orders: OrderService,
    private readonly saga: SagaClients,
    private readonly config: ConfigService,
  ) {}

  onApplicationBootstrap() {
    const every = this.config.getOrThrow<number>('saga.sweepIntervalMs')
    this.timer = setInterval(() => void this.sweep(), every)
    this.timer.unref()
  }

  onModuleDestroy() {
    clearInterval(this.timer)
  }

  async sweep() {
    if (this.running) return
    this.running = true
    try {
      await this.expireUnpaid()
      await this.cancelStuckPending()
      await this.retryReleases()
      await this.retryCommits()
    } catch (err) {
      this.logger.error(`sweep failed: ${rpcInfo(err).message}`)
    } finally {
      this.running = false
    }
  }

  private async expireUnpaid() {
    const timeoutMs = this.config.getOrThrow<number>('saga.paymentTimeoutMs')
    const expired = await this.orderModel
      .find({ status: 'STOCK_RESERVED', updatedAt: { $lt: new Date(Date.now() - timeoutMs) } })
      .limit(BATCH)
    for (const order of expired) {
      const orderId = order._id.toString()
      try {
        // a charge may have gone through just before the timeout: honour it
        const payment = await this.saga.findPayment(orderId)
        if (payment) {
          await this.orders.applyPayment(order, payment.status === 'SUCCEEDED', payment.id).catch(() => null)
          continue
        }
        const cancelled = await this.orders.transition(orderId, 'STOCK_RESERVED', 'CANCELLED', 'Payment timeout', {
          cancelReason: 'Not paid in time',
        })
        if (!cancelled) continue
        this.logger.log(`order ${orderId}: payment timeout, cancelling`)
        this.saga.emit(ORDER_EVENTS.CANCELLED, {
          orderId,
          userId: cancelled.userId,
          status: 'CANCELLED',
          total: cancelled.total,
          note: 'Not paid in time',
        })
        await this.orders.compensate(cancelled)
      } catch (err) {
        this.logger.warn(`order ${orderId}: ${rpcInfo(err).message}`)
      }
    }
  }

  private async cancelStuckPending() {
    const stuck = await this.orderModel
      .find({ status: 'PENDING', updatedAt: { $lt: new Date(Date.now() - STUCK_PENDING_MS) } })
      .limit(BATCH)
    for (const order of stuck) {
      const cancelled = await this.orders.transition(order._id.toString(), 'PENDING', 'CANCELLED', 'Interrupted', {
        cancelReason: 'Order was interrupted, please try again',
      })
      if (cancelled) await this.orders.compensate(cancelled)
    }
  }

  private async retryReleases() {
    const pending = await this.orderModel
      .find({
        status: 'CANCELLED',
        stockReleased: false,
        updatedAt: { $lt: new Date(Date.now() - RELEASE_RETRY_AFTER_MS) },
      })
      .limit(BATCH)
    for (const order of pending) {
      const after = await this.orders.compensate(order)
      if (after.stockReleased) this.logger.log(`order ${order._id}: stock release retried ok`)
    }
  }

  private async retryCommits() {
    const pending = await this.orderModel
      .find({
        status: 'PAID',
        stockCommitted: { $ne: true },
        updatedAt: { $lt: new Date(Date.now() - RELEASE_RETRY_AFTER_MS) },
      })
      .limit(BATCH)
    for (const order of pending) {
      const after = await this.orders.commitStock(order)
      if (after.stockCommitted) this.logger.log(`order ${order._id}: stock commit retried ok`)
    }
  }
}
