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

  return (
    <div className="min-h-screen bg-slate-50 p-6 text-slate-900">
      {state === 'out' ? (
        <AuthForm onDone={() => setState('in')} />
      ) : (
        <main className="mx-auto max-w-3xl">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold">{shop?.name ?? 'Your shop'}</h1>
            <button
              className="text-sm underline"
              onClick={() => signOut().then(() => { setShop(undefined); setState('out'); })}
            >
              Log out
            </button>
          </div>
          {shop && (
            <a className="text-sm underline" href={`/?shop=${shop.slug}`}>View your store</a>
          )}
          <Orders />
          <Products />
        </main>
      )}
    </div>
  );
}