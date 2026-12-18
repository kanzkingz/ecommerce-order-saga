import { Inject, Injectable, Logger } from '@nestjs/common'
import { ClientProxy } from '@nestjs/microservices'
import { firstValueFrom, timeout } from 'rxjs'
import { CLIENTS, INVENTORY, ORDER_EVENTS, PAYMENTS, PRODUCTS } from '@shop/shared'
import type {
  CartLine,
  ChargePayload,
  OrderEvent,
  PaymentDto,
  ProductDto,
} from '@shop/shared'

import { RPC_TIMEOUT_MS } from '../../constants'
import { rethrowRpc } from '../../utils/rpc-error'

/**
 * Everything order-service says to other services.
 * Reads go over TCP; saga commands (reserve, release, charge) over RabbitMQ;
 * order.* events over Redis Pub/Sub.
 */
@Injectable()
export class SagaClients {
  private readonly logger = new Logger('Saga')

  constructor(
    @Inject(CLIENTS.INVENTORY) private readonly inventoryTcp: ClientProxy,
    @Inject(CLIENTS.PAYMENT) private readonly paymentTcp: ClientProxy,
    @Inject(CLIENTS.INVENTORY_RMQ) private readonly inventoryRmq: ClientProxy,
    @Inject(CLIENTS.PAYMENT_RMQ) private readonly paymentRmq: ClientProxy,
    @Inject(CLIENTS.BUS) private readonly bus: ClientProxy,
  ) {}

  getProducts(productIds: string[]) {
    return this.call<ProductDto[]>(this.inventoryTcp, PRODUCTS.GET_MANY, { productIds }, 'inventory-service')
  }

  reserve(orderId: string, items: CartLine[]) {
    return this.call<{ reserved: true }>(this.inventoryRmq, INVENTORY.RESERVE, { orderId, items }, 'inventory-service')
  }

  commit(orderId: string) {
    return this.call<{ committed: boolean }>(this.inventoryRmq, INVENTORY.COMMIT, { orderId }, 'inventory-service')
  }

  release(orderId: string) {
    return this.call<{ released: boolean }>(this.inventoryRmq, INVENTORY.RELEASE, { orderId }, 'inventory-service')
  }

  charge(payload: ChargePayload) {
    return this.call<PaymentDto>(this.paymentRmq, PAYMENTS.CHARGE, payload, 'payment-service')
  }

  /** null when no payment exists for the order */
  async findPayment(orderId: string): Promise<PaymentDto | null> {
    try {
      return await this.call<PaymentDto>(this.paymentTcp, PAYMENTS.GET_BY_ORDER, { orderId }, 'payment-service')
    } catch (e: any) {
      if (e?.getError?.()?.statusCode === 404) return null
      throw e
    }
  }

  emit(pattern: (typeof ORDER_EVENTS)[keyof typeof ORDER_EVENTS], event: OrderEvent) {
    this.bus.emit(pattern, event).subscribe({
      error: (err) => this.logger.error(`emit ${pattern} failed: ${err?.message}`),
    })
  }

  private async call<T>(client: ClientProxy, pattern: string, data: unknown, service: string): Promise<T> {
    try {
      return await firstValueFrom(client.send<T>(pattern, data).pipe(timeout(RPC_TIMEOUT_MS)))
    } catch (err) {
      rethrowRpc(err, service)
    }
  }
}
