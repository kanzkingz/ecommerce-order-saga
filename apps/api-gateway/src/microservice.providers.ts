import { ConfigService } from '@nestjs/config'
import {
  ClientsProviderAsyncOptions,
  MicroserviceOptions,
  Transport,
} from '@nestjs/microservices'
import { RMQ_QUEUE_OPTIONS } from '@shop/shared'

/** TCP server options (request-response). */
export const makeTCPService = (port: number): MicroserviceOptions => ({
  transport: Transport.TCP,
  options: { host: '0.0.0.0', port },
})

/** Redis Pub/Sub subscriber options (event-driven). */
export const makeRedisService = (config: ConfigService): MicroserviceOptions => ({
  transport: Transport.REDIS,
  options: config.getOrThrow('redis'),
})

/** TCP client to another service; host/port come from config key `services.<key>`. */
export const makeTCPClient = (
  name: string,
  key: string,
): ClientsProviderAsyncOptions => ({
  name,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    transport: Transport.TCP,
    options: config.getOrThrow(`services.${key}`),
  }),
})

/** Redis Pub/Sub publisher. */
export const makeRedisClient = (name: string): ClientsProviderAsyncOptions => ({
  name,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    transport: Transport.REDIS,
    options: config.getOrThrow('redis'),
  }),
})

/** RabbitMQ client to a service's queue; queue name comes from config key `rmq.queues.<key>`. */
export const makeRMQClient = (name: string, key: string): ClientsProviderAsyncOptions => ({
  name,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    transport: Transport.RMQ,
    options: {
      urls: config.getOrThrow<string[]>('rmq.urls'),
      queue: config.getOrThrow<string>(`rmq.queues.${key}`),
      queueOptions: RMQ_QUEUE_OPTIONS,
    },
  }),
})
