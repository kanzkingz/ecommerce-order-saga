import { PAYMENT_TIMEOUT_MS, QUEUES } from '@shop/shared'

const int = (v: string | undefined, fallback: number) => parseInt(v ?? '', 10) || fallback

export default () => ({
  rmq: {
    urls: [process.env.RABBITMQ_URL || 'amqp://localhost:5672'],
    queue: QUEUES.ORDER,
    // saga commands go to these queues
    queues: { inventory: QUEUES.INVENTORY, payment: QUEUES.PAYMENT },
  },
  tcpPort: int(process.env.TCP_PORT, 4003),
  database: {
    uri: process.env.MONGO_URL || 'mongodb://localhost:27017',
    dbName: process.env.DB_NAME || 'shop_order_db',
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: int(process.env.REDIS_PORT, 6379),
  },
  services: {
    inventory: {
      host: process.env.INVENTORY_SERVICE_HOST || 'localhost',
      port: int(process.env.INVENTORY_SERVICE_PORT, 4002),
    },
    payment: {
      host: process.env.PAYMENT_SERVICE_HOST || 'localhost',
      port: int(process.env.PAYMENT_SERVICE_PORT, 4004),
    },
  },
  saga: {
    /** STOCK_RESERVED orders older than this are cancelled and their stock returned */
    paymentTimeoutMs: int(process.env.PAYMENT_TIMEOUT_MINUTES, 0) * 60_000 || PAYMENT_TIMEOUT_MS,
    sweepIntervalMs: int(process.env.SWEEP_INTERVAL_SECONDS, 30) * 1000,
  },
  // Optional: POST every order.* event here (e.g. https://webhook.site/...)
  notifyWebhookUrl: process.env.NOTIFY_WEBHOOK_URL || '',
})
