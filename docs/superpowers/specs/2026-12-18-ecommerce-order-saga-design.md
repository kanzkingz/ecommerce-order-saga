# E-Commerce + Order Saga — design

Spec: `~/Downloads/private/01_ecommerce_order_saga_summary.txt`. Reference project: `mini-event-ticket-booking`.

## Intent
Portfolio project showing a distributed transaction done right: an order saga that reserves stock
atomically, charges a (simulated) payment, and compensates (returns stock) when payment fails,
with idempotent steps and no overselling under concurrency.

## Goals / non-goals
- Goals: saga happy + rollback path, atomic stock, idempotency, concurrency test, same dev
  experience as mini-event (per-app `.env`, `pnpm tabs`, local Mongo/Redis/RabbitMQ, admin dashboard).
- Non-goals: coupons, reviews, chat, real payments, shipping.
- Anti-goals: stock that can go negative, stock returned twice, an order stuck forever with stock held.

## Approaches
1. **Orchestration in order-service (picked).** Order-service drives each step with request/reply
   commands over RabbitMQ and owns the state machine. Easy to read and test; one place to see the flow.
2. Choreography (each service reacts to events). Looser coupling, but the flow is spread over
   three services and harder to demo/debug.
3. Fully sync TCP calls. Simplest, but drops the "event-driven saga" point of the brief.

## Layout (mirrors mini-event)
| App | Port | DB / queue |
|---|---|---|
| auth-service | TCP 5001 | auth_db / shop_auth_queue |
| inventory-service | TCP 5002 | inventory_db / shop_inventory_queue |
| order-service (orchestrator) | TCP 5003 | order_db / shop_order_queue |
| payment-service | TCP 5004 | payment_db / shop_payment_queue |
| api-gateway | HTTP 5000 | — |
| web | 3200 | — |
| dashboard-web | 3300 | — |
Shared package `@shop/shared`. Gateway: POST/PATCH/DELETE over RabbitMQ, GET over TCP.
Queues are prefixed `shop_` so they never collide with mini-event on the same local RabbitMQ.

## Saga (order.create → order.pay)
States: `PENDING → STOCK_RESERVED → PAID`, or `→ CANCELLED` (with `cancelReason`).
Every transition is a guarded `findOneAndUpdate({_id, status: <expected>})`; each is appended to
`history[]` for the timeline.
1. `order.create`: validate cart (1–10 lines, qty 1–20), fetch product snapshots (TCP), save PENDING.
2. Command `inventory.reserve {orderId, items}` (RMQ). Inventory inserts a `Reservation`
   (unique `orderId`) then decrements each line with `findOneAndUpdate({_id, stock >= qty}, {$inc})`.
   A short line rolls back the lines already taken and marks the reservation FAILED → 409.
   A repeat call with the same orderId returns the stored result (idempotent).
   - ok → STOCK_RESERVED (201) · out of stock → CANCELLED "Out of stock: <name>" (409).
3. `order.pay {success}`: only from STOCK_RESERVED. Command `payment.charge` (RMQ); payment-service
   stores one `Payment` per orderId (unique) → SUCCEEDED / FAILED; repeats return the stored one.
   - SUCCEEDED → PAID.
   - FAILED → compensating command `inventory.release {orderId}` (reservation RESERVED→RELEASED once,
     then stock `$inc` back) → CANCELLED "Payment failed", `stockReleased: true`.
   - payment-service down → order stays STOCK_RESERVED, user can retry safely.
4. Sweeper in order-service (every 30 s): STOCK_RESERVED older than 15 min → CANCELLED "Payment
   timeout" + release; CANCELLED with `stockReleased: false` → retry release.
Order events (`order.created/paid/cancelled`) go out on Redis Pub/Sub; order-service logs them (notify).

## Frontends
- web: product grid, cart (localStorage), checkout, `/orders` list, `/orders/[id]` timeline with
  Pay success / Pay fail buttons, login/register, profile (same style as mini-event).
- dashboard-web: overview (revenue, orders by status, low stock), products CRUD (stock editable),
  orders list with status filter, users + roles, profile.

## Tests
- `pnpm test:concurrency`: 60 parallel orders for a product with 10 in stock → 10×201, 50×409, stock 0.
- `pnpm test:saga`: pay-fail returns stock; double-pay 409; repeated reserve/release is a no-op.

## Left to the builder
Seed data (≈8 products, admin from `.env`), styling details, README wording.
