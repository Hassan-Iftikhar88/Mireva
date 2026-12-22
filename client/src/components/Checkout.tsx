import { type SyntheticEvent, useRef, useState } from 'react';
import { money, type PlacedOrder, sendOrder } from '../api';

type Props = {
  shopId: string;
  items: { productId: string; qty: number }[];
  totalCents: number;
  onDone: (order: PlacedOrder) => void;
};

const fields = [
  { name: 'customerName', label: 'Full name', type: 'text', placeholder: 'Ali Khan' },
  { name: 'phone', label: 'Phone', type: 'tel', placeholder: '+923001234567' },
  { name: 'address', label: 'Delivery address', type: 'text', placeholder: 'House, street, area, city' },
] as const;

export default function Checkout({ shopId, items, totalCents, onDone }: Props) {
  const [form, setForm] = useState({ customerName: '', phone: '', address: '' });
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  // The same order keeps the same key, so a retry cannot create a second order.
  const last = useRef({ body: '', key: '' });

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    const order = { shopId, ...form, items };
    const body = JSON.stringify(order);
    if (last.current.body !== body) last.current = { body, key: crypto.randomUUID() };

    setSending(true);
    setError('');
    try {
      const placed = await sendOrder(order, last.current.key);
      last.current = { body: '', key: '' }; // the next purchase is a new order
      onDone(placed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-8 space-y-3 rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-lg font-bold">Checkout: Cash on Delivery</h2>
      {fields.map((field) => (
        <label key={field.name} className="block text-sm font-medium">
          {field.label}
          <input
            required
            type={field.type}
            placeholder={field.placeholder}
            value={form[field.name]}
            onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal"
          />
        </label>
      ))}
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button disabled={sending} className="w-full rounded-lg bg-emerald-700 py-3 font-semibold text-white disabled:opacity-50">
        {sending ? 'Placing order...' : `Place order (${money(totalCents)})`}
      </button>
    </form>
  );
}