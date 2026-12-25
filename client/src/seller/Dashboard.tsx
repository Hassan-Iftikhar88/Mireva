import { useEffect, useState } from 'react';
import { api, type MyShop, restoreSession, signOut } from './api';
import AuthForm from './AuthForm';
import Orders from './Orders';
import Products from './Products';

export default function Dashboard() {
  const [state, setState] = useState<'checking' | 'out' | 'in'>('checking');
  const [shop, setShop] = useState<MyShop>();

  useEffect(() => {
    restoreSession()
      .then((ok) => setState(ok ? 'in' : 'out'))
      .catch(() => setState('out'));
  }, []);

  useEffect(() => {
    if (state === 'in') api<MyShop>('/me/shop').then(setShop).catch(() => setState('out'));
  }, [state]);

  if (state === 'checking') return <p className="p-8">Loading...</p>;

  function logOut() {
    signOut().then(() => { setShop(undefined); setState('out'); });
  }

  if (state === 'out') {
    return (
      <div className="min-h-screen bg-paper p-6 text-ink">
        <AuthForm onDone={() => setState('in')} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <p className="font-serif text-xl tracking-[0.2em]">MIREVA <span className="font-sans text-xs tracking-wide text-muted">Seller</span></p>
          <div className="flex items-center gap-3 text-sm">
            {shop && <a className="underline" href={`/?shop=${shop.slug}`}>View store</a>}
            <button type="button" className="bg-ink px-4 py-2 text-paper" onClick={logOut}>Log out</button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pt-8 pb-20">
        <h1 className="font-serif text-4xl">{shop?.name ?? 'Your shop'}</h1>
        <Orders />
        <Products />
      </main>
    </div>
  );
}