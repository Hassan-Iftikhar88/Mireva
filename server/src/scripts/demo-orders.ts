import { randomUUID } from 'node:crypto';

const base = 'http://localhost:4000/api';

async function call(method: string, path: string, body?: object, extra: Record<string, string> = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...extra },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = (await res.json()) as Record<string, string>;
  return { status: res.status, data };
}

const check = (label: string, ok: boolean, detail: unknown) =>
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label} (${detail})`);

const signup = await call('POST', '/auth/register', {
  shopName: 'Order Demo',
  email: `orders-${Date.now()}@example.com`,
  password: 'a-long-demo-password',
});
if (signup.status !== 201) throw new Error(`Signup failed: ${signup.status}`);
const login = { Authorization: `Bearer ${signup.data.accessToken}` };

const added = await call('POST', '/products', { name: 'Shoes', priceCents: 2500, stock: 6 }, login);
const order = {
  shopId: added.data.shopId,
  customerName: 'Demo Buyer',
  phone: '+923001234567',
  address: 'House 1, Street 2, Model Town, Lahore',
  items: [{ productId: added.data._id, qty: 1 }],
};

const noKey = await call('POST', '/orders', order);
check('order without a key is refused', noKey.status === 400, noKey.status);

const key = { 'Idempotency-Key': randomUUID() };
const [first, second] = await Promise.all([
  call('POST', '/orders', order, key),
  call('POST', '/orders', order, key),
]);
check('double click makes one order', first.data.id === second.data.id, `${first.status}, ${second.status}`);
check('normal order is confirmed', first.data.status === 'CONFIRMED', first.data.status);

const risky = await call(
  'POST',
  '/orders',
  { ...order, phone: '+923009999999', address: 'Lahore city', items: [{ productId: added.data._id, qty: 4 }] },
  { 'Idempotency-Key': randomUUID() },
);
check('risky order waits for confirmation', risky.data.status === 'AWAITING_CONFIRMATION', risky.data.status);

const tooMany = await call('POST', '/orders', order, { 'Idempotency-Key': randomUUID() });
const soldOut = await call(
  'POST',
  '/orders',
  { ...order, items: [{ productId: added.data._id, qty: 2 }] },
  { 'Idempotency-Key': randomUUID() },
);
check('cannot buy more than the stock', tooMany.status === 201 && soldOut.status === 409, soldOut.status);

const cancel = await call('PATCH', `/orders/${risky.data.id}`, { status: 'CANCELLED' }, login);
check('seller can cancel the risky order', cancel.data.status === 'CANCELLED', cancel.status);