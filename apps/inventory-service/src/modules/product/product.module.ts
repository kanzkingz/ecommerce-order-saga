import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'

import { mongooseModels } from '../../mongoose.providers'
import { ProductMicroservice } from './product.microservice'
import { ProductService } from './product.service'

@Module({
  imports: [MongooseModule.forFeature(mongooseModels)],
  controllers: [ProductMicroservice],
  providers: [ProductService],
})
export class ProductModule {}
