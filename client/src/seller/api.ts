export type Order = {
  _id: string;
  customerName: string;
  phone: string;
  address: string;
  items: { name: string; qty: number }[];
  totalCents: number;
  status: string;
  riskScore: number;
  riskReasons: string[];
};
export type SellerProduct = { _id: string; name: string; priceCents: number; stock: number; photoVersion?: number };
export type MyShop = { name: string; slug: string };

// The access token is kept only in memory, never in browser storage.
let token = '';
let refreshing: Promise<boolean> | null = null;

async function readJson(res: Response) {
  const data = res.status === 204 ? {} : await res.json();
  if (!res.ok) {
    const details = data.details?.map((d: { field: string; message: string }) => `${d.field}: ${d.message}`);
    throw new Error(details?.join(', ') ?? data.error ?? 'Request failed');
  }
  return data;
}

// Gets a new access token using the protected cookie. Only one request at a time,
// because each refresh token works only once.
export function restoreSession() {
  refreshing ??= fetch('/api/auth/refresh', { method: 'POST' })
    .then(async (res) => {
      if (res.ok) token = (await res.json()).accessToken;
      return res.ok;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export async function signIn(mode: 'login' | 'register', body: object) {
  const res = await fetch(`/api/auth/${mode}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  token = (await readJson(res)).accessToken;
}

export async function signOut() {
  await fetch('/api/auth/logout', { method: 'POST' });
  token = '';
}

// A picture (Blob) is sent as it is; everything else is sent as JSON.
export async function api<T>(path: string, method = 'GET', body?: object): Promise<T> {
  const send = () =>
    fetch(`/api${path}`, {
      method,
      headers: {
        'Content-Type': body instanceof Blob ? body.type : 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: body instanceof Blob ? body : body ? JSON.stringify(body) : undefined,
    });
  let res = await send();
  if (res.status === 401 && (await restoreSession())) res = await send();
  return (await readJson(res)) as T;
}