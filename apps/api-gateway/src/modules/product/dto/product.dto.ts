import { PartialType } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator'

export class CreateProductDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  name: string

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(10_000_000)
  price: number

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(1_000_000)
  stock: number

  /** Emoji or image URL. @example "🎧" */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  image?: string
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}
