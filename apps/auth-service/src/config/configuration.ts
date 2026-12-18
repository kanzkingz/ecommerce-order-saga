import { QUEUES } from '@shop/shared'

export default () => ({
  rmq: {
    urls: [process.env.RABBITMQ_URL || 'amqp://localhost:5672'],
    queue: QUEUES.AUTH,
  },
  tcpPort: parseInt(process.env.TCP_PORT ?? '', 10) || 4001,
  database: {
    uri: process.env.MONGO_URL || 'mongodb://localhost:27017',
    dbName: process.env.DB_NAME || 'shop_auth_db',
  },
  authentication: {
    secret: process.env.JWT_SECRET || 'change-me-dev-only',
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
    hashSize: 10,
  },
  // Optional: seed one admin on boot (only if both are set)
  admin: {
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  },
})
