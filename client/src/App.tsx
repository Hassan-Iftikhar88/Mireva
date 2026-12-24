import { useCallback, useEffect, useState } from 'react';
import { getStore, money, type PlacedOrder, type Store } from './api';
import Checkout from './components/Checkout';
import ProductCard from './components/ProductCard';
import StoreChatbot from './components/StoreChatbot';

// Another shop can be opened with ?shop=its-slug at the end of the address.
const slug = new URLSearchParams(window.location.search).get('shop') ?? 'demo-store';

export default function App() {
  const [store, setStore] = useState<Store>();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [placed, setPlaced] = useState<PlacedOrder>();
  const [error, setError] = useState('');

  const load = useCallback(() => {
    getStore(slug)
      .then(setStore)
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  if (error) return <p className="p-8 text-red-700">{error}</p>;
  if (!store) return <p className="p-8">Loading...</p>;

  const items = Object.entries(cart)
    .filter(([, qty]) => qty > 0)
    .map(([productId, qty]) => ({ productId, qty }));
  const totalCents = store.products.reduce((sum, p) => sum + p.priceCents * (cart[p.id] ?? 0), 0);

  function done(order: PlacedOrder) {
    setPlaced(order);
    setCart({});
    load(); // show the new stock
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <main className="mx-auto max-w-3xl p-6 pb-24">
        <h1 className="text-3xl font-bold">{store.name}</h1>
        <p className="text-slate-500">Powered by Mireva</p>

        {placed && (
          <div role="status" className="mt-6 rounded-xl border border-emerald-300 bg-emerald-50 p-4">
            <p className="font-semibold">
              {placed.status === 'CONFIRMED'
                ? 'Your order is confirmed.'
                : 'Order received. The seller will contact you to confirm it.'}
            </p>
            <p className="text-sm">
              Order {placed.id.slice(-6)} · {money(placed.totalCents)}
            </p>
          </div>
        )}

        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {store.products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              qty={cart[product.id] ?? 0}
              onChange={(qty) => {
                setPlaced(undefined);
                setCart({ ...cart, [product.id]: qty });
              }}
            />
          ))}
        </ul>

        {items.length > 0 && (
          <Checkout shopId={store.id} items={items} totalCents={totalCents} onDone={done} />
        )}
      </main>
      <StoreChatbot shopId={store.id} />
    </div>
  );
}