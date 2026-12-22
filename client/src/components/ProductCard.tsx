import { money, type Product } from '../api';

type Props = { product: Product; qty: number; onChange: (qty: number) => void };

export default function ProductCard({ product, qty, onChange }: Props) {
  const soldOut = product.available === 0;
  const button = 'h-9 w-9 rounded-lg border border-slate-300 text-lg disabled:opacity-40';

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="font-semibold">{product.name}</h2>
      <p className="mt-1 text-xl font-bold text-emerald-700">{money(product.priceCents)}</p>
      <p className="text-sm text-slate-500">
        {soldOut ? 'Sold out' : product.available <= 5 ? `Only ${product.available} left` : 'In stock'}
      </p>
      <div className="mt-3 flex items-center gap-3">
        <button type="button" className={button} disabled={qty === 0} onClick={() => onChange(qty - 1)} aria-label={`Remove one ${product.name}`}>
          −
        </button>
        <span aria-live="polite" className="w-6 text-center">{qty}</span>
        <button type="button" className={button} disabled={qty >= product.available} onClick={() => onChange(qty + 1)} aria-label={`Add one ${product.name}`}>
          +
        </button>
      </div>
    </li>
  );
}