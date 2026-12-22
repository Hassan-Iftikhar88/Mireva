import { type SyntheticEvent, useCallback, useEffect, useState } from 'react';
import { money } from '../api';
import { api, type SellerProduct } from './api';

export default function Products() {
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [error, setError] = useState('');
  const input = 'rounded-lg border border-slate-300 px-3 py-2';

  const load = useCallback(() => {
    api<SellerProduct[]>('/products')
      .then(setProducts)
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  async function add(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError('');
    try {
      await api('/products', 'POST', {
        name: data.get('name'),
        priceCents: Math.round(Number(data.get('price')) * 100),
        stock: Number(data.get('stock')),
      });
      form.reset();
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">Products</h2>
      <ul className="mt-2 rounded-xl border border-slate-200 bg-white p-4">
        {products.length === 0 && <li className="text-slate-500">No products yet.</li>}
        {products.map((p) => (
          <li key={p._id} className={p.stock <= 5 ? 'text-red-700' : ''}>
            {p.name} · {money(p.priceCents)} · {p.stock} in stock{p.stock <= 5 && ' (low)'}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-3 flex flex-wrap gap-2">
        <input name="name" required placeholder="Product name" aria-label="Product name" className={input} />
        <input name="price" type="number" min="0.01" step="0.01" required placeholder="Price ($)" aria-label="Price in dollars" className={`${input} w-32`} />
        <input name="stock" type="number" min="0" step="1" required placeholder="Stock" aria-label="Stock" className={`${input} w-28`} />
        <button className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white">Add product</button>
      </form>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </section>
  );
}