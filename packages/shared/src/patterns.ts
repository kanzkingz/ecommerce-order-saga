/** Request-response message patterns (same handlers serve TCP and RabbitMQ). */
export const AUTH = {
  REGISTER: 'auth.register',
  LOGIN: 'auth.login',
  PROFILE: 'auth.profile',
  LIST_USERS: 'auth.list_users',
  FIND_USERS: 'auth.find_users',
  SET_ROLES: 'auth.set_roles',
  UPDATE_PROFILE: 'auth.update_profile',
} as const

export const PRODUCTS = {
  LIST: 'product.list',
  GET: 'product.get',
  GET_MANY: 'product.get_many',
  CREATE: 'product.create',
  UPDATE: 'product.update',
  DELETE: 'product.delete',
  STATS: 'product.stats',
} as const

/** Saga commands sent by order-service (RabbitMQ). */
export const INVENTORY = {
  RESERVE: 'inventory.reserve',
  RELEASE: 'inventory.release',
  /** order PAID: the held stock is sold, no longer held */
  COMMIT: 'inventory.commit',
} as const

export const ORDERS = {
  CREATE: 'order.create',
  PAY: 'order.pay',
  LIST_MINE: 'order.list_mine',
  GET: 'order.get',
  LIST_ALL: 'order.list_all',
  STATS: 'order.stats',
} as const

export const PAYMENTS = {
  CHARGE: 'payment.charge',
  GET_BY_ORDER: 'payment.get_by_order',
} as const

/** Fire-and-forget order events (Redis Pub/Sub). */
export const ORDER_EVENTS = {
  CREATED: 'order.created',
  PAID: 'order.paid',
  CANCELLED: 'order.cancelled',
} as const

/** DI tokens for ClientProxy instances. */
export const CLIENTS = {
  AUTH: 'AUTH_SERVICE',
  INVENTORY: 'INVENTORY_SERVICE',
  ORDER: 'ORDER_SERVICE',
  PAYMENT: 'PAYMENT_SERVICE',
  BUS: 'EVENT_BUS',
  // RabbitMQ clients: writes and saga commands go here, reads go over TCP
  AUTH_RMQ: 'AUTH_SERVICE_RMQ',
  INVENTORY_RMQ: 'INVENTORY_SERVICE_RMQ',
  ORDER_RMQ: 'ORDER_SERVICE_RMQ',
  PAYMENT_RMQ: 'PAYMENT_SERVICE_RMQ',
} as const

/** One RabbitMQ queue per service (prefixed so they never collide with other local projects). */
export const QUEUES = {
  AUTH: 'shop_auth_queue',
  INVENTORY: 'shop_inventory_queue',
  ORDER: 'shop_order_queue',
  PAYMENT: 'shop_payment_queue',
} as const

/**
 * Must match on both sides (RabbitMQ rejects a queue re-declared with other args).
 * messageTtl = the RPC timeout: a command for a service that is down expires
 * instead of running later after the caller already gave up.
 */
export const RMQ_QUEUE_OPTIONS = { durable: true, messageTtl: 5000 } as const
