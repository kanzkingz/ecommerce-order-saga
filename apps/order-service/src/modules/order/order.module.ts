import { Module } from '@nestjs/common'
import { ClientsModule } from '@nestjs/microservices'
import { MongooseModule } from '@nestjs/mongoose'
import { CLIENTS } from '@shop/shared'

import { makeRMQClient, makeRedisClient, makeTCPClient } from '../../microservice.providers'
import { mongooseModels } from '../../mongoose.providers'
import { OrderMicroservice } from './order.microservice'
import { OrderService } from './order.service'
import { OrderSweeper } from './order.sweeper'
import { SagaClients } from './saga.clients'

@Module({
  imports: [
    MongooseModule.forFeature(mongooseModels),
    ClientsModule.registerAsync([
      makeTCPClient(CLIENTS.INVENTORY, 'inventory'),
      makeTCPClient(CLIENTS.PAYMENT, 'payment'),
      makeRMQClient(CLIENTS.INVENTORY_RMQ, 'inventory'),
      makeRMQClient(CLIENTS.PAYMENT_RMQ, 'payment'),
      makeRedisClient(CLIENTS.BUS),
    ]),
  ],
  controllers: [OrderMicroservice],
  providers: [SagaClients, OrderService, OrderSweeper],
})
export class OrderModule {}
