import { Module } from '@nestjs/common'
import { ConfigModule, ConfigService } from '@nestjs/config'
import { APP_FILTER, APP_GUARD } from '@nestjs/core'
import { JwtModule } from '@nestjs/jwt'
import { ClientsModule } from '@nestjs/microservices'
import { CLIENTS } from '@shop/shared'

import configuration from '../../config/configuration'
import { RpcToHttpExceptionFilter } from '../../filters/rpc-to-http-exception.filter'
import { makeRMQClient, makeTCPClient } from '../../microservice.providers'
import { AdminController } from '../admin/admin.controller'
import { AuthController } from '../auth/auth.controller'
import { JwtAuthGuard } from '../auth/jwt-auth.guard'
import { OrderController } from '../order/order.controller'
import { ProductController } from '../product/product.controller'
import { AppController } from './app.controller'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      load: [configuration],
    }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow('authentication.secret'),
      }),
    }),
    ClientsModule.registerAsync([
      makeTCPClient(CLIENTS.AUTH, 'auth'),
      makeTCPClient(CLIENTS.INVENTORY, 'inventory'),
      makeTCPClient(CLIENTS.ORDER, 'order'),
      makeRMQClient(CLIENTS.AUTH_RMQ, 'auth'),
      makeRMQClient(CLIENTS.INVENTORY_RMQ, 'inventory'),
      makeRMQClient(CLIENTS.ORDER_RMQ, 'order'),
    ]),
  ],
  controllers: [AppController, AuthController, ProductController, OrderController, AdminController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: RpcToHttpExceptionFilter },
  ],
})
export class AppModule {}
