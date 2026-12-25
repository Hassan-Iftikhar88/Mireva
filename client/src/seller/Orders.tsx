import { useCallback, useEffect, useState } from 'react';
import { money } from '../api';
import { api, type Order } from './api';

type Row = Order & { createdAt?: string; discountCents?: number; deliveryCents?: number };

const actions: Record<string, { to: string; label: string; warn?: string }[]> = {
  AWAITING_CONFIRMATION: [
    { to: 'CONFIRMED', label: 'Confirm' },
    { to: 'CANCELLED', label: 'Cancel', warn: 'Cancel this order?' },
  ],
  CONFIRMED: [
    { to: 'RETURNED', label: 'Mark returned', warn: 'Mark this order as returned?' },
    { to: 'CANCELLED', label: 'Cancel', warn: 'Cancel this order?' },
  ],
};

const tabs = {
  all: { label: 'All', match: () => true },
  waiting: { label: 'To confirm', match: (o: Row) => o.status === 'AWAITING_CONFIRMATION' },
  confirmed: { label: 'Confirmed', match: (o: Row) => o.status === 'CONFIRMED' },
  closed: { label: 'Cancelled or returned', match: (o: Row) => o.status === 'CANCELLED' || o.status === 'RETURNED' },
};

const badges: Record<string, string> = {
  AWAITING_CONFIRMATION: 'bg-amber-100 text-amber-900',
  CONFIRMED: 'bg-green-100 text-green-900',
  CANCELLED: 'bg-line text-muted',
  RETURNED: 'bg-red-100 text-red-900',
};

export default function Orders() {
  const [orders, setOrders] = useState<Row[]>([]);
  const [tab, setTab] = useState<keyof typeof tabs>('all');
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api<Row[]>('/orders')
      .then(setOrders)
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  async function change(id: string, status: string, warn?: string) {
    if (warn && !window.confirm(warn)) return;
    setError('');
    try {
      await api(`/orders/${id}`, 'PATCH', { status });
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const confirmed = orders.filter(tabs.confirmed.match);
  const sales = confirmed.reduce((sum, o) => sum + o.totalCents, 0);
  const stats = [
    { label: 'Confirmed sales', value: money(sales) },
    { label: 'Orders to confirm', value: String(orders.filter(tabs.waiting.match).length) },
    { label: 'Confirmed orders', value: String(confirmed.length) },
    { label: 'Average order', value: money(confirmed.length ? Math.round(sales / confirmed.length) : 0) },
  ];
  const shown = orders.filter(tabs[tab].match);

  return (
    <>
      <section aria-label="Sales summary" className="mt-8">
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="border border-line bg-white p-4">
              <dt className="text-xs tracking-wide text-muted uppercase">{s.label}</dt>
              <dd className="mt-2 font-serif text-3xl tabular-nums">{s.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-muted">From your latest 100 orders. With Cash on Delivery, confirmed does not yet mean paid.</p>
      </section>

      <section className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl">Orders</h2>
          <button type="button" className="text-sm underline" onClick={load}>Refresh</button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {(Object.keys(tabs) as (keyof typeof tabs)[]).map((key) => (
            <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)} className={`rounded-full border px-4 py-1.5 text-sm ${tab === key ? 'border-ink bg-ink text-paper' : 'border-line bg-white'}`}>
              {tabs[key].label}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        {shown.length === 0 && <p className="mt-4 text-muted">No orders here.</p>}
        <ul className="mt-4 space-y-3">
          {shown.map((order) => (
            <li key={order._id} className="border border-line bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-medium">{order.customerName}</p>
                  <p className="text-xs text-muted">
                    #{order._id.slice(-6)}
                    {order.createdAt && ` · ${new Date(order.createdAt).toLocaleString()}`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium tabular-nums">{money(order.totalCents)}</p>
                  {!!order.discountCents && <p className="text-xs text-green-800">after {money(order.discountCents)} discount</p>}
                  {!!order.deliveryCents && <p className="text-xs text-muted">includes {money(order.deliveryCents)} delivery</p>}
                </div>
              </div>
              <p className="mt-3 text-sm">{order.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</p>
              <p className="text-sm text-muted">{order.phone} · {order.address}</p>
              <p className={`mt-1 text-sm ${order.riskScore >= 50 ? 'text-red-700' : 'text-muted'}`}>
                Risk {order.riskScore}/100: {order.riskReasons.join(', ') || 'no warning signs'}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className={`mr-auto px-3 py-1 text-xs uppercase ${badges[order.status] ?? ''}`}>{order.status.replaceAll('_', ' ')}</span>
                {actions[order.status]?.map((a) => (
                  <button key={a.to} type="button" onClick={() => change(order._id, a.to, a.warn)} className="border border-ink px-3 py-1.5 text-sm transition hover:bg-ink hover:text-paper">
                    {a.label}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}