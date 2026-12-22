const base = 'http://localhost:4000/api';

async function call(method: string, path: string, body?: object, token?: string) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, data: (await res.json()) as { accessToken?: string } };
}

const check = (label: string, ok: boolean, status: number) =>
  console.log(`${ok ? 'PASS' : 'FAIL'}: ${label} (${status})`);

const email = `demo-${Date.now()}@example.com`;
const password = 'a-long-demo-password';

const signup = await call('POST', '/auth/register', { shopName: 'Demo Shop', email, password });
check('seller can sign up', signup.status === 201, signup.status);

const blocked = await call('GET', '/products');
check('no login, no access', blocked.status === 401, blocked.status);

const product = { name: 'Shoes', priceCents: 2500, stock: 3 };
const added = await call('POST', '/products', product, signup.data.accessToken);
check('logged-in owner can add a product', added.status === 201, added.status);

let last = 0;
for (let i = 0; i < 6; i++) {
  last = (await call('POST', '/auth/login', { email, password: 'wrong-password' })).status;
}
check('repeated wrong passwords are blocked', last === 429, last);