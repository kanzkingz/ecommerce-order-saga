import { Type } from 'class-transformer'
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsMongoId,
  Max,
  Min,
  ValidateNested,
} from 'class-validator'
import { MAX_CART_LINES, MAX_QTY_PER_LINE } from '@shop/shared'

export class CartLineDto {
  @IsMongoId()
  productId: string

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_QTY_PER_LINE)
  quantity: number
}

export class CreateOrderDto {
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_CART_LINES)
  @ValidateNested({ each: true })
  @Type(() => CartLineDto)
  items: CartLineDto[]
}

/** Simulated payment result (no real payment gateway). */
export class PayOrderDto {
  @IsBoolean()
  success: boolean
}
