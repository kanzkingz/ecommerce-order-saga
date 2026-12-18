import { Body, Controller, Get, HttpCode, Inject, Param, Post } from '@nestjs/common'
import { ClientProxy } from '@nestjs/microservices'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { CLIENTS, ORDERS } from '@shop/shared'
import type { JwtPayload, OrderDto } from '@shop/shared'

import { CurrentUser } from '../../decorators/auth.decorator'
import { call } from '../../utils/rpc'
import { CreateOrderDto, PayOrderDto } from './dto/order.dto'

@ApiTags('orders')
@ApiBearerAuth()
@Controller('orders')
export class OrderController {
  // reads (GET) over TCP, writes (POST) over RabbitMQ
  constructor(
    @Inject(CLIENTS.ORDER) private readonly orderClient: ClientProxy,
    @Inject(CLIENTS.ORDER_RMQ) private readonly orderRmq: ClientProxy,
  ) {}

  /** Starts the saga: 201 STOCK_RESERVED, or 409 (order saved as CANCELLED) when out of stock. */
  @Post()
  create(@CurrentUser() user: JwtPayload, @Body() dto: CreateOrderDto) {
    return call<OrderDto>(this.orderRmq, ORDERS.CREATE, { userId: user.sub, items: dto.items })
  }

  @Get()
  listMine(@CurrentUser() user: JwtPayload) {
    return call<OrderDto[]>(this.orderClient, ORDERS.LIST_MINE, { userId: user.sub })
  }

  @Get(':id')
  get(@CurrentUser() user: JwtPayload, @Param('id') orderId: string) {
    return call<OrderDto>(this.orderClient, ORDERS.GET, { userId: user.sub, orderId })
  }

  /** Simulated payment: PAID, or CANCELLED with the stock returned. */
  @Post(':id/pay')
  @HttpCode(200)
  pay(@CurrentUser() user: JwtPayload, @Param('id') orderId: string, @Body() dto: PayOrderDto) {
    return call<OrderDto>(this.orderRmq, ORDERS.PAY, { userId: user.sub, orderId, success: dto.success })
  }
}
