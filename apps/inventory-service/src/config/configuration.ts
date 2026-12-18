import { QUEUES } from '@shop/shared'

export default () => ({
  rmq: {
    urls: [process.env.RABBITMQ_URL || 'amqp://localhost:5672'],
    queue: QUEUES.INVENTORY,
  },
  tcpPort: parseInt(process.env.TCP_PORT ?? '', 10) || 4002,
  database: {
    uri: process.env.MONGO_URL || 'mongodb://localhost:27017',
    dbName: process.env.DB_NAME || 'shop_inventory_db',
  },
  seedProducts: process.env.SEED_PRODUCTS !== 'false',
  lowStockAt: 5,
})
