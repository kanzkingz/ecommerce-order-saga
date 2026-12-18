// Small helpers shared by the test scripts (gateway on :4000, admin seeded from auth-service .env).
export const API = process.env.API_URL || 'http://localhost:4000/api'
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@shop.local'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin1234'

export async function req(method, path, body, token) {
  const res = await fetch(API + path, {
    method,
    headers: { 'content-type': 'application/json', ...(token && { authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  })
  return { status: res.status, body: await res.json().catch(() => ({})) }
}

export const fail = (msg) => {
  console.error('✗ ' + msg)
  process.exit(1)
}
export const ok = (msg) => console.log('✓ ' + msg)
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function adminToken() {
  const r = await req('POST', '/auth/login', { email: ADMIN_EMAIL, password: ADMIN_PASSWORD })
  if (r.status !== 200) fail(`admin login failed (${r.status}): set ADMIN_EMAIL/ADMIN_PASSWORD`)
  return r.body.accessToken
}

export async function buyerToken(name = 'Buyer') {
  const email = `${name.toLowerCase()}${Date.now()}${Math.random().toString(36).slice(2, 6)}@test.local`
  const r = await req('POST', '/auth/register', { email, password: 'secret123', name })
  if (r.status !== 201) fail(`register failed: ${JSON.stringify(r.body)}`)
  return r.body.accessToken
}

export async function makeProduct(admin, stock, price = 100) {
  const r = await req('POST', '/products', { name: `Test item ${Date.now()}`, price, stock, image: '🧪' }, admin)
  if (r.status !== 201) fail(`create product failed: ${JSON.stringify(r.body)}`)
  return r.body
}

export const stockOf = async (id) => (await req('GET', `/products/${id}`)).body.stock
