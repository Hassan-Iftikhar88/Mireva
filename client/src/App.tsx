import { useCallback, useEffect, useRef, useState } from 'react';
import { getStore, money, type PlacedOrder, type Store } from './api';
import Bag from './components/Bag';
import Drawer from './components/Drawer';
import { AnnouncementBar, Footer, Header, Hero, OfferBanner, PromiseStrip } from './components/Layout';
import ProductCard, { Photo } from './components/ProductCard';
import StoreChatbot from './components/StoreChatbot';
import { useStored } from './useStored';

// Another shop can be opened with ?shop=its-slug at the end of the address.
const slug = new URLSearchParams(window.location.search).get('shop') ?? 'mireva';

type Cart = Record<string, number>;
const isCart = (v: unknown): v is Cart =>
  typeof v === 'object' && v !== null && !Array.isArray(v) &&
  Object.values(v).every((n) => Number.isInteger(n) && (n as number) >= 0);
const isList = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const isText = (v: unknown): v is string => typeof v === 'string';

const sorts = {
  featured: 'Featured',
  low: 'Price: low to high',
  high: 'Price: high to low',
  name: 'Name: A to Z',
};

export default function App() {
  const [store, setStore] = useState<Store>();
  const [error, setError] = useState('');
  const [cart, setCart] = useStored<Cart>(`bag:${slug}`, {}, isCart);
  const [wishes, setWishes] = useStored<string[]>(`wish:${slug}`, [], isList);
  const [code, setCode] = useStored<string>(`code:${slug}`, '', isText);
  const [panel, setPanel] = useState<'bag' | 'wishlist'>();
  const [placed, setPlaced] = useState<PlacedOrder>();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<keyof typeof sorts>('featured');
  const [inStock, setInStock] = useState(false);
  const [toast, setToast] = useState('');
  const search = useRef<HTMLInputElement>(null);

  const load = useCallback(() => {
    getStore(slug)
      .then(setStore)
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 2500);
    return () => clearTimeout(timer);
  }, [toast]);

  if (error) return <p role="alert" className="p-8 text-red-700">{error}</p>;

  if (!store) {
    return (
      <div aria-busy="true" aria-label="Loading the shop" className="mx-auto grid max-w-7xl grid-cols-2 gap-4 p-8 lg:grid-cols-4">
        {[1, 2, 3, 4].map((n) => <div key={n} className="aspect-[4/5] animate-pulse bg-line" />)}
      </div>
    );
  }

  // Stock may have changed since the bag was saved, so it is capped to what is left.
  const lines = store.products
    .map((product) => ({ product, qty: Math.min(cart[product.id] ?? 0, product.available) }))
    .filter((line) => line.qty > 0);
  const bagCount = lines.reduce((sum, l) => sum + l.qty, 0);
  const wished = store.products.filter((p) => wishes.includes(p.id));

  const shown = store.products
    .filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()))
    .filter((p) => !inStock || p.available > 0)
    .sort((a, b) => {
      if (sort === 'low') return a.priceCents - b.priceCents;
      if (sort === 'high') return b.priceCents - a.priceCents;
      if (sort === 'name') return a.name.localeCompare(b.name);
      return 0;
    });
  const filtered = query !== '' || inStock || sort !== 'featured';

  function setQty(productId: string, qty: number) {
    setPlaced(undefined);
    setCart((old) => ({ ...old, [productId]: qty }));
  }

  function add(productId: string) {
    const product = store?.products.find((p) => p.id === productId);
    if (!product) return;
    setQty(productId, Math.min((cart[productId] ?? 0) + 1, product.available));
    setToast(`${product.name} added to your bag`);
  }

  const toggleWish = (id: string) =>
    setWishes((old) => (old.includes(id) ? old.filter((x) => x !== id) : [...old, id]));

  function done(order: PlacedOrder) {
    setPlaced(order);
    setCart({});
    setCode('');
    load(); // show the new stock
  }

  function close() {
    setPanel(undefined);
    setPlaced(undefined);
  }

  const promo = store.promos[0];

  return (
    <div id="top" className="min-h-screen bg-paper font-sans text-ink">
      <AnnouncementBar promos={store.promos} freeFromCents={store.delivery.freeFromCents} />
      <Header
        bagCount={bagCount}
        wishCount={wished.length}
        onBag={() => setPanel('bag')}
        onWishlist={() => setPanel('wishlist')}
        onSearch={() => {
          search.current?.scrollIntoView({ block: 'center' });
          search.current?.focus({ preventScroll: true });
        }}
      />
      <main>
        <Hero />
        <PromiseStrip />

        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <section id="shop" className="scroll-mt-20 pt-16">
            <h2 className="text-center font-serif text-4xl">The collection</h2>
            <div className="mt-8 flex flex-wrap items-center gap-3 border-y border-line py-4 text-sm">
              <input ref={search} type="search" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search products" placeholder="Search products" className="w-full border border-line bg-white px-3 py-2 sm:w-auto sm:flex-1" />
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} className="accent-ink" />
                In stock only
              </label>
              <select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof sorts)} aria-label="Sort products" className="border border-line bg-white px-3 py-2">
                {Object.entries(sorts).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
              {filtered && (
                <button type="button" className="underline" onClick={() => { setQuery(''); setInStock(false); setSort('featured'); }}>
                  Clear all
                </button>
              )}
            </div>

            {shown.length === 0 ? (
              <p className="py-16 text-center text-muted">Nothing matches. Try another word or clear the filters.</p>
            ) : (
              <ul className="mt-8 grid grid-cols-2 gap-x-3 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
                {shown.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    inBag={cart[product.id] ?? 0}
                    wished={wishes.includes(product.id)}
                    onAdd={() => add(product.id)}
                    onWish={() => toggleWish(product.id)}
                  />
                ))}
              </ul>
            )}
          </section>

          {promo && (
            <OfferBanner promo={promo} applied={code === promo.code} onApply={() => { setCode(promo.code); setToast(`Code ${promo.code} added`); }} />
          )}
        </div>
      </main>
      <Footer />

      <Drawer title="Your bag" open={panel === 'bag'} onClose={close}>
        <Bag
          shopId={store.id}
          lines={lines}
          promos={store.promos}
          delivery={store.delivery}
          code={code}
          placed={placed}
          onCode={setCode}
          onQty={setQty}
          onSave={(id) => { if (!wishes.includes(id)) toggleWish(id); setQty(id, 0); }}
          onPlaced={done}
          onClose={close}
        />
      </Drawer>

      <Drawer title="Wishlist" open={panel === 'wishlist'} onClose={close}>
        {wished.length === 0 && <p className="py-8 text-center text-muted">Tap ♡ on a product to save it here.</p>}
        <ul className="divide-y divide-line">
          {wished.map((p) => (
            <li key={p.id} className="flex gap-4 py-4">
              <Photo name={p.name} src={p.photo} className="h-24 w-20 shrink-0" />
              <div className="flex-1 text-sm">
                <p>{p.name}</p>
                <p className="tabular-nums">{money(p.priceCents)}</p>
                <div className="mt-3 flex gap-4">
                  <button type="button" className="underline disabled:text-muted" disabled={p.available === 0} onClick={() => { add(p.id); toggleWish(p.id); }}>
                    {p.available === 0 ? 'Sold out' : 'Move to bag'}
                  </button>
                  <button type="button" className="text-muted underline" onClick={() => toggleWish(p.id)}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </Drawer>

      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-20 flex justify-center px-4">
        {toast && <p className="rise bg-ink px-5 py-3 text-sm text-paper shadow-lg">{toast}</p>}
      </div>
      <StoreChatbot shopId={store.id} />
    </div>
  );
}