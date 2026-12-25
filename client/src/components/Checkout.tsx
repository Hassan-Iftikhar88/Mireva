import { type SyntheticEvent, useState } from 'react';
import { money, type PlacedOrder, sendOrder } from '../api';

type Props = {
  shopId: string;
  items: { productId: string; qty: number }[];
  promoCode: string | undefined;
  totalCents: number;
  onDone: (order: PlacedOrder) => void;
};

// The same order keeps the same key, so a retry cannot create a second order.
// Kept outside the form so it survives going back to the bag.
let last = { body: '', key: '' };

// The server checks these again; these messages only help the customer.
const fields = [
  { name: 'customerName', label: 'Full name', type: 'text', auto: 'name', placeholder: 'Ali Khan',
    check: (v: string) => v.trim().length >= 2, error: 'Please enter your name.' },
  { name: 'phone', label: 'Phone', type: 'tel', auto: 'tel', placeholder: '+923001234567',
    check: (v: string) => /^\+[1-9]\d{9,14}$/.test(v), error: 'Start with + and country code, no spaces.' },
  { name: 'address', label: 'Delivery address', type: 'text', auto: 'street-address', placeholder: 'House, street, area, city',
    check: (v: string) => v.trim().length >= 10, error: 'Please enter your full address.' },
] as const;

export default function Checkout({ shopId, items, promoCode, totalCents, onDone }: Props) {
  const [form, setForm] = useState({ customerName: '', phone: '', address: '' });
  const [tried, setTried] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    setTried(true);
    if (!fields.every((f) => f.check(form[f.name]))) return;

    const order = { shopId, ...form, items, promoCode };
    const body = JSON.stringify(order);
    if (last.body !== body) last = { body, key: crypto.randomUUID() };

    setSending(true);
    setError('');
    try {
      const placed = await sendOrder(order, last.key);
      last = { body: '', key: '' }; // the next purchase is a new order
      onDone(placed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSending(false);
    }
  }

  return (
    <form noValidate onSubmit={submit} className="mt-6 space-y-4">
      <h3 className="font-serif text-xl">Delivery details</h3>
      {fields.map((f) => {
        const bad = tried && !f.check(form[f.name]);
        return (
          <label key={f.name} className="block text-sm">
            {f.label}
            <input
              type={f.type}
              autoComplete={f.auto}
              placeholder={f.placeholder}
              value={form[f.name]}
              aria-invalid={bad}
              onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
              className={`mt-1 w-full border bg-white px-3 py-2.5 ${bad ? 'border-red-700' : 'border-line'}`}
            />
            {bad && <span className="mt-1 block text-red-700">{f.error}</span>}
          </label>
        );
      })}
      <p className="border border-line bg-white p-3 text-sm">Payment: <strong>Cash on Delivery</strong></p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button disabled={sending} className="w-full bg-ink py-3.5 text-sm text-paper disabled:opacity-50">
        {sending ? 'Placing order...' : `Place order · ${money(totalCents)}`}
      </button>
    </form>
  );
}