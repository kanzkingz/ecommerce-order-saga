import { QUEUES } from '@shop/shared'

const int = (v: string | undefined, fallback: number) => parseInt(v ?? '', 10) || fallback

export default () => ({
  port: int(process.env.PORT, 4000),
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:3000,http://localhost:3100').split(','),
  authentication: {
    secret: process.env.JWT_SECRET || 'change-me-dev-only',
  },
  rmq: {
    urls: [process.env.RABBITMQ_URL || 'amqp://localhost:5672'],
    queues: { auth: QUEUES.AUTH, inventory: QUEUES.INVENTORY, order: QUEUES.ORDER },
  },
  services: {
    auth: {
      host: process.env.AUTH_SERVICE_HOST || 'localhost',
      port: int(process.env.AUTH_SERVICE_PORT, 4001),
    },
    inventory: {
      host: process.env.INVENTORY_SERVICE_HOST || 'localhost',
      port: int(process.env.INVENTORY_SERVICE_PORT, 4002),
    },
    order: {
      host: process.env.ORDER_SERVICE_HOST || 'localhost',
      port: int(process.env.ORDER_SERVICE_PORT, 4003),
    },
  },
})
