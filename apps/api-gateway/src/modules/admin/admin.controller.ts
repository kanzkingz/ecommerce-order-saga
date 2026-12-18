import { Body, Controller, Get, Inject, Param, Patch, Query } from '@nestjs/common'
import { ClientProxy } from '@nestjs/microservices'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { AUTH, CLIENTS, ORDERS, PRODUCTS } from '@shop/shared'
import type {
  AdminOrderDto,
  AdminOverview,
  InventoryStats,
  JwtPayload,
  OrderDto,
  OrderStats,
  Paginated,
  UserDto,
} from '@shop/shared'

import { CurrentUser, Roles } from '../../decorators/auth.decorator'
import { call } from '../../utils/rpc'
import { ListOrdersQueryDto, ListUsersQueryDto, SetRolesDto } from './dto/admin.dto'

/** Admin-only reads for the dashboard. The overview fans out to auth, inventory and order services in parallel. */
@ApiTags('admin')
@ApiBearerAuth()
@Roles('admin')
@Controller('admin')
export class AdminController {
  constructor(
    @Inject(CLIENTS.AUTH) private readonly authClient: ClientProxy,
    @Inject(CLIENTS.INVENTORY) private readonly inventoryClient: ClientProxy,
    @Inject(CLIENTS.ORDER) private readonly orderClient: ClientProxy,
    @Inject(CLIENTS.AUTH_RMQ) private readonly authRmq: ClientProxy, // writes go over RabbitMQ
  ) {}

  @Get('overview')
  async overview(): Promise<AdminOverview> {
    const [users, inventory, orders] = await Promise.all([
      call<Paginated<UserDto>>(this.authClient, AUTH.LIST_USERS, { limit: 1 }),
      call<InventoryStats>(this.inventoryClient, PRODUCTS.STATS),
      call<OrderStats>(this.orderClient, ORDERS.STATS),
    ])
    return { users: users.total, inventory, orders }
  }

  /** No cross-DB join: fetch the page, then look up its users in one call to auth-service. */
  @Get('orders')
  async orders(@Query() query: ListOrdersQueryDto): Promise<Paginated<AdminOrderDto>> {
    const page = await call<Paginated<OrderDto>>(this.orderClient, ORDERS.LIST_ALL, query)
    return { ...page, items: await this.withUsers(page.items) }
  }

  @Get('orders/:id')
  async order(@Param('id') orderId: string): Promise<AdminOrderDto> {
    const order = await call<OrderDto>(this.orderClient, ORDERS.GET, { orderId })
    const [withUser] = await this.withUsers([order])
    return withUser
  }

  @Get('users')
  users(@Query() query: ListUsersQueryDto) {
    return call<Paginated<UserDto>>(this.authClient, AUTH.LIST_USERS, query)
  }

  @Patch('users/:id/roles')
  setRoles(@Param('id') id: string, @Body() dto: SetRolesDto, @CurrentUser() me: JwtPayload) {
    return call<UserDto>(this.authRmq, AUTH.SET_ROLES, { userId: id, roles: dto.roles, actorId: me.sub })
  }

  private async withUsers(orders: OrderDto[]): Promise<AdminOrderDto[]> {
    const ids = [...new Set(orders.map((o) => o.userId))]
    const users = ids.length ? await call<UserDto[]>(this.authClient, AUTH.FIND_USERS, { ids }) : []
    const byId = new Map(users.map((u) => [u.id, { name: u.name, email: u.email }]))
    return orders.map((o) => ({ ...o, user: byId.get(o.userId) ?? null }))
  }
}
