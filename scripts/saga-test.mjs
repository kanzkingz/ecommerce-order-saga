// Saga happy path + rollback path + idempotency.
//   usage: pnpm test:saga
import { createRequire } from 'node:module'
import { adminToken, buyerToken, fail, makeProduct, ok, req, sleep, stockOf } from './lib.mjs'

const admin = await adminToken()
const buyer = await buyerToken()
const order = (items) => req('POST', '/orders', { items }, buyer)
const pay = (id, success) => req('POST', `/orders/${id}/pay`, { success }, buyer)

// 1) happy path: PENDING -> STOCK_RESERVED -> PAID
{
  const p = await makeProduct(admin, 5, 250)
  const o = await order([{ productId: p.id, quantity: 2 }])
  if (o.status !== 201 || o.body.status !== 'STOCK_RESERVED') fail(`create: ${o.status} ${JSON.stringify(o.body)}`)
  if (o.body.total !== 500) fail(`total should be 500, got ${o.body.total}`)
  if ((await stockOf(p.id)) !== 3) fail('stock should be 3 after reserving 2')
  const paid = await pay(o.body.id, true)
  if (paid.status !== 200 || paid.body.status !== 'PAID') fail(`pay ok: ${paid.status} ${JSON.stringify(paid.body)}`)
  const steps = paid.body.history.map((h) => h.status).join(' > ')
  if (steps !== 'PENDING > STOCK_RESERVED > PAID') fail(`history: ${steps}`)
  if ((await stockOf(p.id)) !== 3) fail('stock must stay 3 after a paid order')
  ok(`happy path: ${steps}, stock 5 → 3`)
}

// 2) rollback: payment fails -> CANCELLED + stock returned (compensating transaction)
{
  const p = await makeProduct(admin, 5)
  const o = await order([{ productId: p.id, quantity: 4 }])
  if ((await stockOf(p.id)) !== 1) fail('stock should be 1 after reserving 4')
  const failed = await pay(o.body.id, false)
  if (failed.body.status !== 'CANCELLED' || failed.body.cancelReason !== 'Payment failed' || !failed.body.stockReleased) {
    fail(`pay fail: ${JSON.stringify(failed.body)}`)
  }
  if ((await stockOf(p.id)) !== 5) fail(`stock should be back to 5, got ${await stockOf(p.id)}`)
  const again = await pay(o.body.id, true)
  if (again.status !== 409) fail(`paying a cancelled order should be 409, got ${again.status}`)
  if ((await stockOf(p.id)) !== 5) fail('stock changed after a rejected pay')
  ok('payment failed → CANCELLED, 4 units returned (5 → 1 → 5); paying again → 409')
}

// 3) double click on Pay: one payment, one 409
{
  const p = await makeProduct(admin, 3)
  const o = await order([{ productId: p.id, quantity: 1 }])
  const [a, b] = await Promise.all([pay(o.body.id, true), pay(o.body.id, true)])
  const codes = [a.status, b.status].sort().join(',')
  if (codes !== '200,409') fail(`double pay gave ${codes}`)
  ok('two Pay clicks at once → 200 + 409, order PAID once')
}

// 4) out of stock: order saved as CANCELLED, nothing held; multi-line all-or-nothing
{
  const plenty = await makeProduct(admin, 10)
  const scarce = await makeProduct(admin, 1)
  const o = await order([
    { productId: plenty.id, quantity: 3 },
    { productId: scarce.id, quantity: 2 },
  ])
  if (o.status !== 409 || !/Out of stock/.test(o.body.message)) fail(`expected 409 out of stock, got ${o.status} ${JSON.stringify(o.body)}`)
  if ((await stockOf(plenty.id)) !== 10) fail('the line that fit must be rolled back')
  const mine = await req('GET', '/orders', undefined, buyer)
  const last = mine.body[0]
  if (last.status !== 'CANCELLED' || !last.stockReleased) fail(`last order should be CANCELLED: ${JSON.stringify(last)}`)
  ok('out of stock → 409, order CANCELLED, the other line rolled back (all or nothing)')
}

// 5) same product twice in one cart is merged
{
  const p = await makeProduct(admin, 5)
  const o = await order([
    { productId: p.id, quantity: 2 },
    { productId: p.id, quantity: 1 },
  ])
  if (o.status !== 201 || o.body.items.length !== 1 || o.body.items[0].quantity !== 3) {
    fail(`merge: ${o.status} ${JSON.stringify(o.body)}`)
  }
  await pay(o.body.id, false)
  if ((await stockOf(p.id)) !== 5) fail(`merged rollback should restore 5, got ${await stockOf(p.id)}`)
  ok('duplicate lines merged (2 + 1 = 3) and returned once on rollback')
}

// 6) product deleted before checkout / bad input
{
  const p = await makeProduct(admin, 2)
  const del = await req('DELETE', `/products/${p.id}`, undefined, admin)
  if (del.status !== 200) fail(`delete product: ${del.status}`)
  const o = await order([{ productId: p.id, quantity: 1 }])
  if (o.status !== 404) fail(`ordering a deleted product should be 404, got ${o.status}`)
  const bad = await order([{ productId: p.id, quantity: 0 }])
  if (bad.status !== 400) fail(`quantity 0 should be 400, got ${bad.status}`)
  const neg = await req('PATCH', `/products/${p.id}`, { stock: -1 }, admin)
  if (neg.status !== 400) fail(`negative stock should be 400, got ${neg.status}`)
  ok('deleted product → 404, quantity 0 → 400, negative stock → 400')
}

// 7) a product held by an open order can't be deleted
{
  const p = await makeProduct(admin, 2)
  const o = await order([{ productId: p.id, quantity: 1 }])
  const del = await req('DELETE', `/products/${p.id}`, undefined, admin)
  if (del.status !== 409) fail(`delete while reserved should be 409, got ${del.status}`)
  await pay(o.body.id, true)
  const after = await req('DELETE', `/products/${p.id}`, undefined, admin)
  if (after.status !== 200) fail(`delete after the order is paid should be 200, got ${after.status}`)
  ok('deleting a held product → 409; once the order is paid (stock sold) → 200')
}

// 8) saga commands are idempotent (talk to inventory-service directly over TCP)
{
  const require = createRequire(new URL('../apps/order-service/package.json', import.meta.url))
  const { ClientProxyFactory, Transport } = require('@nestjs/microservices')
  const { firstValueFrom } = require('rxjs')
  const inv = ClientProxyFactory.create({ transport: Transport.TCP, options: { host: 'localhost', port: 4002 } })
  const send = (pattern, data) => firstValueFrom(inv.send(pattern, data)).catch((e) => ({ error: e }))

  const p = await makeProduct(admin, 5)
  const orderId = `idem-${Date.now()}`
  const items = [{ productId: p.id, quantity: 2 }]
  await send('inventory.reserve', { orderId, items })
  await send('inventory.reserve', { orderId, items }) // repeated command
  if ((await stockOf(p.id)) !== 3) fail(`repeated reserve took stock twice: ${await stockOf(p.id)}`)
  const r1 = await send('inventory.release', { orderId })
  const r2 = await send('inventory.release', { orderId }) // repeated compensation
  if (!r1.released || r2.released !== false) fail(`release results: ${JSON.stringify([r1, r2])}`)
  if ((await stockOf(p.id)) !== 5) fail(`repeated release returned stock twice: ${await stockOf(p.id)}`)

  // release before reserve (timeout case): a late reserve must not take stock
  const lateId = `late-${Date.now()}`
  await send('inventory.release', { orderId: lateId })
  const late = await send('inventory.reserve', { orderId: lateId, items })
  if (!late.error || (await stockOf(p.id)) !== 5) fail('late reserve after release took stock')
  inv.close()
  ok('reserve ×2 takes stock once, release ×2 returns it once, late reserve after release refused')
}

await sleep(50)
console.log('\nAll saga checks passed.')
