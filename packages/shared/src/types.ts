export const ALL_ROLES = ['user', 'admin'] as const
export type Role = (typeof ALL_ROLES)[number]

export const hasRole = (u: { roles?: Role[] } | null | undefined, role: Role) =>
  !!u?.roles?.includes(role)

/* ---- limits shared by gateway validation and services ---- */
export const MAX_CART_LINES = 10
export const MAX_QTY_PER_LINE = 20
/** STOCK_RESERVED orders not paid within this time are cancelled and their stock returned. */
export const PAYMENT_TIMEOUT_MS = 15 * 60_000

export interface UserDto {
  id: string
  email: string
  name: string
  roles: Role[]
  mobile?: string
  location?: string
  /** data:image/... URL (small, resized in the browser) */
  avatar?: string
  createdAt?: string
}

export interface AuthResult {
  accessToken: string
  user: UserDto
}

export interface JwtPayload {
  sub: string
  email: string
  roles: Role[]
}

/* ---- products / inventory ---- */
export interface ProductDto {
  id: string
  name: string
  description: string
  price: number
  stock: number
  /** emoji or image URL shown on the card */
  image: string
  createdAt: string
}

export interface CreateProductPayload {
  name: string
  description?: string
  price: number
  stock: number
  image?: string
}

export interface UpdateProductPayload extends Partial<CreateProductPayload> {
  productId: string
}

export interface CartLine {
  productId: string
  quantity: number
}

export interface ReservePayload {
  orderId: string
  items: CartLine[]
}

export interface ReleasePayload {
  orderId: string
}

export interface InventoryStats {
  products: number
  unitsInStock: number
  lowStock: { id: string; name: string; stock: number }[]
}

/* ---- orders ---- */
export const ORDER_STATUSES = ['PENDING', 'STOCK_RESERVED', 'PAID', 'CANCELLED'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]

export interface OrderItem {
  productId: string
  name: string
  image: string
  price: number
  quantity: number
}

export interface OrderHistoryEntry {
  status: OrderStatus
  at: string
  note?: string
}

export interface OrderDto {
  id: string
  userId: string
  items: OrderItem[]
  total: number
  status: OrderStatus
  cancelReason?: string
  /** true once reserved stock went back to inventory (or nothing was ever reserved) */
  stockReleased: boolean
  history: OrderHistoryEntry[]
  createdAt: string
  updatedAt: string
}

export interface CreateOrderPayload {
  userId: string
  items: CartLine[]
}

export interface PayOrderPayload {
  userId: string
  orderId: string
  success: boolean
}

/** Body of order.* events on the bus. */
export interface OrderEvent {
  orderId: string
  userId: string
  status: OrderStatus
  total: number
  note?: string
}

/* ---- payments ---- */
export type PaymentStatus = 'SUCCEEDED' | 'FAILED'

export interface PaymentDto {
  id: string
  orderId: string
  userId: string
  amount: number
  status: PaymentStatus
  createdAt: string
}

export interface ChargePayload {
  orderId: string
  userId: string
  amount: number
  /** simulated result chosen by the user */
  success: boolean
}

/* ---- auth payloads ---- */
export interface RegisterPayload {
  email: string
  password: string
  name: string
}
export interface LoginPayload {
  email: string
  password: string
}

/** Error shape every service throws inside RpcException. */
export interface RpcErrorBody {
  statusCode: number
  message: string
}

/* ---- admin ---- */
export interface Paginated<T> {
  items: T[]
  total: number
  page: number
  limit: number
}

export interface PageQuery {
  page?: number
  limit?: number
}

export interface ListUsersQuery extends PageQuery {
  search?: string
}

export interface ListOrdersQuery extends PageQuery {
  status?: OrderStatus
}

export interface StatusStat {
  count: number
  revenue: number
}

export interface OrderStats {
  byStatus: Record<OrderStatus, StatusStat>
  /** last 14 days (Asia/Bangkok), oldest first; revenue = PAID only */
  daily: { date: string; orders: number; revenue: number }[]
  /** paid units per product, best first */
  topProducts: { productId: string; name: string; units: number; revenue: number }[]
}

export interface AdminOverview {
  users: number
  inventory: InventoryStats
  orders: OrderStats
}

/** Admin order row: order + who placed it (joined at the gateway). */
export interface AdminOrderDto extends OrderDto {
  user: { name: string; email: string } | null
}

export interface SetRolesPayload {
  userId: string
  roles: Role[]
  actorId: string
}

/** Profile edit; an empty string clears mobile/location/avatar. */
export interface UpdateProfilePayload {
  userId: string
  name?: string
  email?: string
  mobile?: string
  location?: string
  avatar?: string
}

/** Same product twice in one cart -> one line (so a rollback can never return a line twice). */
export const mergeLines = (items: CartLine[]): CartLine[] => {
  const byId = new Map<string, number>()
  for (const { productId, quantity } of items) {
    byId.set(productId, (byId.get(productId) ?? 0) + quantity)
  }
  return [...byId].map(([productId, quantity]) => ({ productId, quantity }))
}
