// 60 buyers race for a product with 10 in stock: exactly 10 orders may reserve stock.
//   usage: pnpm test:concurrency
import { adminToken, buyerToken, fail, makeProduct, ok, req, stockOf } from './lib.mjs'

const STOCK = 10
const REQUESTS = 60

const admin = await adminToken()
const product = await makeProduct(admin, STOCK)
const buyers = await Promise.all(Array.from({ length: 6 }, (_, i) => buyerToken(`Racer${i}`)))

console.log(`→ ${REQUESTS} concurrent orders for ${STOCK} units…`)
const results = await Promise.all(
  Array.from({ length: REQUESTS }, (_, i) =>
    req('POST', '/orders', { items: [{ productId: product.id, quantity: 1 }] }, buyers[i % buyers.length]),
  ),
)
const count = (s) => results.filter((r) => r.status === s).length
console.log(`  201 reserved: ${count(201)}   409 out of stock: ${count(409)}   other: ${REQUESTS - count(201) - count(409)}`)
const other = results.find((r) => r.status !== 201 && r.status !== 409)
if (other) fail(`unexpected response ${other.status}: ${JSON.stringify(other.body)}`)

const left = await stockOf(product.id)
console.log(`  stock now: ${left}`)
if (count(201) !== STOCK || left !== 0) fail('overselling detected!')
if (!results.filter((r) => r.status === 201).every((r) => r.body.status === 'STOCK_RESERVED')) {
  fail('a 201 order is not STOCK_RESERVED')
}
ok(`no overselling: ${STOCK} reserved, ${REQUESTS - STOCK} cancelled as out of stock, stock 0`)
