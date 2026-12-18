# 🛍 E-Commerce + Order Saga

Next.js + NestJS microservices + MongoDB. A small shop whose checkout is a **distributed transaction**:
reserve stock → charge payment → mark paid, and when payment fails, a **compensating transaction**
gives the stock back. No overselling under concurrency, every step idempotent.

| App | Port | What it does | DB / queue |
|---|---|---|---|
| `web` | 3000 | Shop: products, cart, checkout, order timeline, simulated payment, profile | — |
| `dashboard-web` | 3100 | Admin: overview, products & stock, orders, users & roles, profile | — |
| `api-gateway` | 4000 | HTTP API, JWT, roles, RpcException → HTTP status, Swagger at `/docs` | — |
| `auth-service` | TCP 4001 | Register, login, JWT, roles, profile | `shop_auth_db` / `shop_auth_queue` |
| `inventory-service` | TCP 4002 | Products, atomic stock reserve / release | `shop_inventory_db` / `shop_inventory_queue` |
| `order-service` | TCP 4003 | **Saga orchestrator**, order state machine, sweeper | `shop_order_db` / `shop_order_queue` |
| `payment-service` | TCP 4004 | Simulated charge, one payment per order | `shop_payment_db` / `shop_payment_queue` |

Shared DTOs, message patterns and limits live in `packages/shared` (`@shop/shared`).

## Transports

```
browser ──HTTP──> web / dashboard-web ──HTTP──> api-gateway
                                                  │  GET            → TCP
                                                  │  POST/PATCH/DEL → RabbitMQ
                                                  ▼
          auth-service   inventory-service   order-service ──RabbitMQ──> inventory (reserve/release)
                                                  │        ──RabbitMQ──> payment   (charge)
                                                  │        ──TCP──────> inventory (product snapshot), payment (lookup)
                                                  └──Redis Pub/Sub──> order.created / order.paid / order.cancelled (notify log / webhook)
```

Every service is a Nest hybrid app: the same `@MessagePattern` handlers answer on TCP and on its RabbitMQ queue.
Queues use `{ durable: true, messageTtl: 5000 }` (= the RPC timeout): a command for a service that is down expires
instead of running late.

## The saga

```
                 reserve ok              pay ok
  PENDING ───────────────> STOCK_RESERVED ───────> PAID
     │                          │
     │ out of stock             │ pay failed / not paid in 15 min
     ▼                          ▼
  CANCELLED  <──────────────  CANCELLED  + release stock (compensation)
```

1. **`POST /api/orders`** → order-service validates the cart (1–10 lines, qty 1–20, duplicate lines merged),
   snapshots name/price from inventory, saves the order **PENDING**.
2. Command **`inventory.reserve`**: a `Reservation` (unique `orderId`) is stored, then each line is an atomic
   `findOneAndUpdate({ _id, stock: { $gte: qty } }, { $inc: { stock: -qty } })`. If one line is short, the lines
   already taken are put back and the reservation is marked FAILED → order **CANCELLED** ("Out of stock: …"), HTTP 409.
   Otherwise → **STOCK_RESERVED**, HTTP 201.
3. **`POST /api/orders/:id/pay {success}`** (only from STOCK_RESERVED) → command **`payment.charge`**.
   payment-service stores one `Payment` per `orderId`; a repeat returns the stored one.
   - SUCCEEDED → **PAID** + command **`inventory.commit`** (RESERVED → COMMITTED: the stock is sold, no longer held).
   - FAILED → **CANCELLED** + command **`inventory.release`** (RESERVED → RELEASED once, then stock `$inc` back).
4. **Sweeper** (order-service, every 30 s):
   - STOCK_RESERVED older than 15 min → checks payment-service first (applies a payment that already went through),
     otherwise **CANCELLED** "Not paid in time" + release.
   - CANCELLED with `stockReleased: false` (inventory was down) → retries the release.
   - PENDING stuck for over a minute (crash mid-saga) → CANCELLED + release.

### Why it can't oversell or double-return

| Risk | Guard |
|---|---|
| Two buyers take the last unit | conditional `$inc` with `stock >= qty` in the filter |
| Same product twice in one cart | lines merged before reserving |
| Reserve command delivered twice | unique `Reservation.orderId`; repeat returns the stored result |
| Release called twice (pay fail + sweeper) | release only flips `RESERVED → RELEASED` once |
| Reserve arrives *after* a release (timeout) | release stores a RELEASED tombstone; the late reserve is refused |
| Pay clicked twice | one `Payment` per order + guarded `STOCK_RESERVED → PAID`; second call 409 |
| Admin edits stock while orders reserve | stock change applied as compare-and-set `$inc`, not an absolute `$set` |
| Delete a product an open order holds | refused with 409 |
| Paid order keeps the product locked forever | on PAID, inventory marks the reservation COMMITTED (sold); sweeper retries if that call fails |

## Run it locally (no Docker)

Needs Node 22+, pnpm 9, and local services: MongoDB `:27017`, Redis `:6379`, RabbitMQ `:5672`.

```bash
brew services start mongodb-community redis rabbitmq
```

```bash
pnpm install:all
```

Each app has its own `.env` (copy from `.env.example`). `JWT_SECRET` must match in `auth-service` and `api-gateway`.
The admin in `auth-service/.env` (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) is created on first start; 8 products are seeded.

```bash
pnpm tabs
```

Opens one iTerm tab per app (watch mode). Or everything in one terminal: `pnpm dev`.

- Shop: http://localhost:3000
- Admin: http://localhost:3100
- Swagger: http://localhost:4000/docs
- RabbitMQ UI: http://localhost:15672 (`rabbitmq-plugins enable rabbitmq_management` once)

> Don't run `pnpm build:all` while the watch tabs are running: it empties `dist` under them. Use `pnpm typecheck`.

### With Docker

```bash
docker compose up --build
```

## Tests (backend running)

```bash
pnpm test:concurrency
```

60 parallel orders for a product with 10 in stock → exactly 10 × 201, 50 × 409, stock 0.

```bash
pnpm test:saga
```

Happy path, payment failure rollback, double Pay, out-of-stock all-or-nothing, merged lines, deleted product,
delete-while-held, and idempotent reserve/release (talks to inventory-service directly over TCP).

## API

| Method | Path | Auth | Transport |
|---|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | — | RMQ |
| GET / PATCH | `/api/auth/me` | user | TCP / RMQ |
| GET | `/api/products`, `/api/products/:id` | — | TCP |
| POST / PATCH / DELETE | `/api/products[/:id]` | admin | RMQ |
| POST | `/api/orders` | user | RMQ |
| POST | `/api/orders/:id/pay` `{ "success": true }` | user | RMQ |
| GET | `/api/orders`, `/api/orders/:id` | user | TCP |
| GET | `/api/admin/overview`, `/api/admin/orders[/:id]`, `/api/admin/users` | admin | TCP |
| PATCH | `/api/admin/users/:id/roles` | admin | RMQ |
