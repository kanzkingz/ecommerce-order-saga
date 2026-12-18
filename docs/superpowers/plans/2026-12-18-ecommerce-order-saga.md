# E-Commerce Order Saga Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** New monorepo `ecommerce-order-saga` with an orchestrated order saga (reserve stock → pay → compensate).

**Architecture:** Copy mini-event-ticket-booking's skeleton (Nest hybrid TCP+RMQ+Redis services, gateway, two Next apps,
shared package), rename to `@shop/*`, replace event/booking domains with inventory/order/payment. Order-service orchestrates
with RMQ request/reply commands.

**Tech Stack:** pnpm 9 workspaces, NestJS 11, Mongoose 8, RabbitMQ (amqplib), Redis, Next.js 16, TS 5.9.

**Spec:** `docs/superpowers/specs/2026-12-18-ecommerce-order-saga-design.md`

## Global Constraints
- Ports: auth 5001, inventory 5002, order 5003, payment 5004, gateway 5050 (5000 is taken by macOS AirPlay), web 3200, dashboard 3300.
- Queues: `shop_auth_queue`, `shop_inventory_queue`, `shop_order_queue`, `shop_payment_queue`; `RMQ_QUEUE_OPTIONS = { durable: true, messageTtl: 5000 }`.
- Local infra: Mongo `mongodb://localhost:27017`, Redis 6379, RabbitMQ `amqp://localhost:5672`. DBs auth_db, inventory_db, order_db, payment_db.
- Gateway: POST/PATCH/DELETE over RMQ, GET over TCP. Cart: 1–10 lines, qty 1–20 per line.
- Never run `nest build`/`build:all` while the user's watch tabs run; check with `npx tsc --noEmit -p .`.
- No secrets in git; `.env` files gitignored; no commits unless the user asks.

## Review Focus
- Same product twice in one cart → merge lines before reserving (else a partial rollback can double-return). Test in Task 3.
- Product deleted/edited between add-to-cart and checkout → 404 / snapshot uses current price. Test in Task 4.
- Pay clicked twice fast → exactly one payment, second call 409. Test in Task 6.
- Inventory down during compensation → order CANCELLED with `stockReleased:false`, sweeper releases later. Test in Task 6.
- Admin lowers stock below 0 / deletes a product with active reservations → 400 / 409. Test in Task 3.

---

### Task 1: Scaffold from mini-event
**Files:** copy repo (no node_modules/dist/.next/.git/.env*), rename `@shop/shared`→`@shop/shared`, rename apps
`event-service`→`inventory-service`, `booking-service`→`order-service`, add `payment-service` (from event-service skeleton);
update root `package.json` scripts, `scripts/open-terminals.sh` app lists, `docker-compose.yml`, `.env`/`.env.example` per app.
- [ ] `pnpm install` succeeds; `pnpm build:shared` passes.

### Task 2: Shared contracts
**Files:** `packages/shared/src/{patterns,types}.ts`
**Produces:** `AUTH` (unchanged), `PRODUCTS {LIST, GET, GET_MANY, CREATE, UPDATE, DELETE}`, `INVENTORY {RESERVE, RELEASE}`,
`ORDERS {CREATE, PAY, LIST_MINE, GET, LIST_ALL, STATS}`, `PAYMENTS {CHARGE, GET_BY_ORDER}`, `ORDER_EVENTS {CREATED, PAID, CANCELLED}`;
types `ProductDto{id,name,description,price,stock,image}`, `OrderStatus`, `OrderItem{productId,name,price,quantity}`,
`OrderDto{id,userId,items,total,status,cancelReason?,stockReleased,history:{status,at,note?}[],createdAt,updatedAt}`,
`PaymentDto{id,orderId,amount,status:'SUCCEEDED'|'FAILED'}`, `ReservePayload{orderId,items:{productId,quantity}[]}`.
- [ ] `tsc` on shared passes.

### Task 3: inventory-service
Products CRUD + seed 8 products; `Reservation{orderId unique, items, status RESERVED|RELEASED|FAILED}`.
`reserve(p): Promise<{reserved:true}>` (merge duplicate lines, atomic `$inc` with `stock>=qty`, rollback taken lines on short → 409 "Out of stock: <name>"; repeat call returns stored result);
`release({orderId}): Promise<{released:boolean}>` (RESERVED→RELEASED once, then `$inc` back).
Update rejects stock < 0 (400); delete refused while a RESERVED reservation references it (409).
- [ ] tsc passes; covered by Task 7 scripts.

### Task 4: payment-service
`Payment{orderId unique, userId, amount, status}`; `charge({orderId,userId,amount,success}) → PaymentDto`, duplicate key returns existing.
- [ ] tsc passes.

### Task 5: order-service (orchestrator)
State machine per spec §Saga; guarded transitions with `history` push; RMQ clients to inventory + payment, TCP client to inventory (GET_MANY);
Redis `ORDER_EVENTS` + notify log; sweeper (30 s, 15 min timeout, retry release); `listAll`, `stats` for dashboard.
- [ ] tsc passes.

### Task 6: api-gateway
Controllers: auth (reuse), products (GET public, admin POST/PATCH/DELETE), orders (`POST /orders`, `POST /orders/:id/pay {success}`, GET mine/one),
admin (users/roles reuse, `GET /admin/orders`, `GET /admin/overview`). DTOs with class-validator per Global Constraints.
- [ ] tsc passes; curl happy path returns STOCK_RESERVED then PAID.

### Task 7: Tests
`scripts/concurrency-test.mjs` (60 × qty 1 on a 10-stock product → 10×201, 50×409, stock 0);
`scripts/saga-test.mjs` (pay fail → stock back + CANCELLED; double pay 409; dup lines merged; inventory reserve repeated = no-op).
- [ ] both print PASS.

### Task 8: web (3200)
Product grid, cart (localStorage), checkout, `/orders`, `/orders/[id]` timeline + Pay buttons, login/register/profile (copied style).
- [ ] browser check: buy → pay fail → stock back.

### Task 9: dashboard-web (3300)
Overview, products CRUD, orders (status filter), users/roles, profile.
- [ ] browser check as seeded admin.

### Task 10: README
Architecture, saga diagram (happy + rollback), run steps, tests.
