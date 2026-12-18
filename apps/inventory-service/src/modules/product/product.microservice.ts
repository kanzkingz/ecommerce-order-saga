import { Controller } from '@nestjs/common'
import { MessagePattern, Payload } from '@nestjs/microservices'
import { INVENTORY, PRODUCTS } from '@shop/shared'
import type {
  CreateProductPayload,
  ReleasePayload,
  ReservePayload,
  UpdateProductPayload,
} from '@shop/shared'

import { ProductService } from './product.service'

@Controller()
export class ProductMicroservice {
  constructor(private readonly productService: ProductService) {}

  @MessagePattern(PRODUCTS.LIST)
  list() {
    return this.productService.list()
  }

  @MessagePattern(PRODUCTS.GET)
  get(@Payload() payload: { productId: string }) {
    return this.productService.get(payload.productId)
  }

  @MessagePattern(PRODUCTS.GET_MANY)
  getMany(@Payload() payload: { productIds: string[] }) {
    return this.productService.getMany(payload.productIds)
  }

  @MessagePattern(PRODUCTS.CREATE)
  create(@Payload() payload: CreateProductPayload) {
    return this.productService.create(payload)
  }

  @MessagePattern(PRODUCTS.UPDATE)
  update(@Payload() payload: UpdateProductPayload) {
    return this.productService.update(payload)
  }

  @MessagePattern(PRODUCTS.DELETE)
  remove(@Payload() payload: { productId: string }) {
    return this.productService.remove(payload.productId)
  }

  @MessagePattern(PRODUCTS.STATS)
  stats() {
    return this.productService.stats()
  }

  /** Saga step 2 (command from order-service). */
  @MessagePattern(INVENTORY.RESERVE)
  reserve(@Payload() payload: ReservePayload) {
    return this.productService.reserve(payload)
  }

  /** Saga compensation (command from order-service). */
  @MessagePattern(INVENTORY.RELEASE)
  release(@Payload() payload: ReleasePayload) {
    return this.productService.release(payload)
  }

  /** Order paid (command from order-service). */
  @MessagePattern(INVENTORY.COMMIT)
  commit(@Payload() payload: ReleasePayload) {
    return this.productService.commit(payload)
  }
}
