import { Body, Controller, Delete, Get, Inject, Param, Patch, Post } from '@nestjs/common'
import { ClientProxy } from '@nestjs/microservices'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { CLIENTS, PRODUCTS } from '@shop/shared'
import type { ProductDto } from '@shop/shared'

import { Public, Roles } from '../../decorators/auth.decorator'
import { call } from '../../utils/rpc'
import { CreateProductDto, UpdateProductDto } from './dto/product.dto'

@ApiTags('products')
@Controller('products')
export class ProductController {
  // reads (GET) over TCP, writes (POST/PATCH/DELETE) over RabbitMQ
  constructor(
    @Inject(CLIENTS.INVENTORY) private readonly inventoryClient: ClientProxy,
    @Inject(CLIENTS.INVENTORY_RMQ) private readonly inventoryRmq: ClientProxy,
  ) {}

  @Public()
  @Get()
  list() {
    return call<ProductDto[]>(this.inventoryClient, PRODUCTS.LIST)
  }

  @Public()
  @Get(':id')
  get(@Param('id') productId: string) {
    return call<ProductDto>(this.inventoryClient, PRODUCTS.GET, { productId })
  }

  @ApiBearerAuth()
  @Roles('admin')
  @Post()
  create(@Body() dto: CreateProductDto) {
    return call<ProductDto>(this.inventoryRmq, PRODUCTS.CREATE, dto)
  }

  @ApiBearerAuth()
  @Roles('admin')
  @Patch(':id')
  update(@Param('id') productId: string, @Body() dto: UpdateProductDto) {
    return call<ProductDto>(this.inventoryRmq, PRODUCTS.UPDATE, { ...dto, productId })
  }

  @ApiBearerAuth()
  @Roles('admin')
  @Delete(':id')
  remove(@Param('id') productId: string) {
    return call<{ deleted: true }>(this.inventoryRmq, PRODUCTS.DELETE, { productId })
  }
}
