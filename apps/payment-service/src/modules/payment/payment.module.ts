import { Module } from '@nestjs/common'
import { MongooseModule } from '@nestjs/mongoose'

import { mongooseModels } from '../../mongoose.providers'
import { PaymentMicroservice } from './payment.microservice'
import { PaymentService } from './payment.service'

@Module({
  imports: [MongooseModule.forFeature(mongooseModels)],
  controllers: [PaymentMicroservice],
  providers: [PaymentService],
})
export class PaymentModule {}
