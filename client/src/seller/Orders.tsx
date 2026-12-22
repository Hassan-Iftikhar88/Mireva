import { useCallback, useEffect, useState } from 'react';
import { money } from '../api';
import { api, type Order } from './api';

const actions: Record<string, { to: string; label: string }[]> = {
  AWAITING_CONFIRMATION: [
    { to: 'CONFIRMED', label: 'Confirm' },
    { to: 'CANCELLED', label: 'Cancel' },
  ],
  CONFIRMED: [
    { to: 'RETURNED', label: 'Mark returned' },
    { to: 'CANCELLED', label: 'Cancel' },
  ],
};

export default function Orders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api<Order[]>('/orders')
      .then(setOrders)
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  async function change(id: string, status: string) {
    setError('');
    try {
      await api(`/orders/${id}`, 'PATCH', { status });
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  return (
    <section className="mt-8">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Orders</h2>
        <button className="text-sm underline" onClick={load}>Refresh</button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {orders.length === 0 && <p className="mt-2 text-slate-500">No orders yet.</p>}
      <ul className="mt-3 space-y-3">
        {orders.map((order) => (
          <li key={order._id} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="font-semibold">
              {order.customerName} · {money(order.totalCents)} · {order.status.replaceAll('_', ' ')}
            </p>
            <p className="text-sm">{order.phone}, {order.address}</p>
            <p className="text-sm">{order.items.map((i) => `${i.qty} × ${i.name}`).join(', ')}</p>
            <p className={`text-sm ${order.riskScore >= 50 ? 'text-red-700' : 'text-slate-500'}`}>
              Risk {order.riskScore}/100: {order.riskReasons.join(', ') || 'no warning signs'}
            </p>
            <div className="mt-2 flex gap-2">
              {actions[order.status]?.map((action) => (
                <button
                  key={action.to}
                  onClick={() => change(order._id, action.to)}
                  className="rounded-lg border border-slate-300 px-3 py-1 text-sm"
                >
                  {action.label}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}