import { ConfigService } from '@nestjs/config'
import {
  ClientsProviderAsyncOptions,
  MicroserviceOptions,
  Transport,
} from '@nestjs/microservices'
import { RMQ_QUEUE_OPTIONS } from '@shop/shared'

/** Reconnect if Redis drops or restarts while running. (Startup still fails fast if Redis is down.) */
const REDIS_RETRY = { retryAttempts: Number.MAX_SAFE_INTEGER, retryDelay: 2000 }

/** TCP server options (request-response reads). */
export const makeTCPService = (port: number): MicroserviceOptions => ({
  transport: Transport.TCP,
  options: { host: '0.0.0.0', port },
})

/** RabbitMQ consumer options (writes and saga commands on the service's own queue). */
export const makeRMQService = (config: ConfigService): MicroserviceOptions => ({
  transport: Transport.RMQ,
  options: {
    urls: config.getOrThrow<string[]>('rmq.urls'),
    queue: config.getOrThrow<string>('rmq.queue'),
    queueOptions: RMQ_QUEUE_OPTIONS,
  },
})

/** Redis Pub/Sub subscriber options (event-driven). */
export const makeRedisService = (config: ConfigService): MicroserviceOptions => ({
  transport: Transport.REDIS,
  options: { ...config.getOrThrow('redis'), ...REDIS_RETRY },
})

/** TCP client to another service; host/port come from config key `services.<key>`. */
export const makeTCPClient = (name: string, key: string): ClientsProviderAsyncOptions => ({
  name,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    transport: Transport.TCP,
    options: config.getOrThrow(`services.${key}`),
  }),
})

/** RabbitMQ client to another service's queue; queue name comes from config key `rmq.queues.<key>`. */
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

/** Redis Pub/Sub publisher. */
export const makeRedisClient = (name: string): ClientsProviderAsyncOptions => ({
  name,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => ({
    transport: Transport.REDIS,
    options: { ...config.getOrThrow('redis'), ...REDIS_RETRY },
  }),
})
