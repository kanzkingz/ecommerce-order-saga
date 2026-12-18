import { QUEUES } from '@shop/shared'

export default () => ({
  rmq: {
    urls: [process.env.RABBITMQ_URL || 'amqp://localhost:5672'],
    queue: QUEUES.PAYMENT,
  },
  tcpPort: parseInt(process.env.TCP_PORT ?? '', 10) || 4004,
  database: {
    uri: process.env.MONGO_URL || 'mongodb://localhost:27017',
    dbName: process.env.DB_NAME || 'shop_payment_db',
  },
})
