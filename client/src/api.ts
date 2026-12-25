export type Product = { id: string; name: string; priceCents: number; available: number; photo?: string };
export type Promo = { code: string; percent: number };
export type Delivery = {
  freeFromCents: number;
  tiers: { maxItems: number; cents: number }[];
  otherCents: number;
};
export type Store = { id: string; name: string; products: Product[]; promos: Promo[]; delivery: Delivery };
export type PlacedOrder = { id: string; status: string; totalCents: number };

export const money = (cents: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);

async function readJson<T>(res: Response): Promise<T> {
  const data = await res.json();
  if (!res.ok) {
    const details = data.details?.map((d: { field: string; message: string }) => `${d.field}: ${d.message}`);
    throw new Error(details?.join(', ') ?? data.error ?? 'Request failed');
  }
  return data as T;
}

export const getStore = (slug: string) =>
  fetch(`/api/shops/${encodeURIComponent(slug)}`).then((res) => readJson<Store>(res));

export const sendOrder = (order: object, idempotencyKey: string) =>
  fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify(order),
  }).then((res) => readJson<PlacedOrder>(res));