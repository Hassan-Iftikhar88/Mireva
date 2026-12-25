import { type SyntheticEvent, useState } from 'react';
import { type Delivery, money, type PlacedOrder, type Product, type Promo } from '../api';
import Checkout from './Checkout';
import { Photo } from './ProductCard';

type Props = {
  shopId: string;
  lines: { product: Product; qty: number }[];
  promos: Promo[];
  delivery: Delivery;
  code: string;
  placed: PlacedOrder | undefined;
  onCode: (code: string) => void;
  onQty: (productId: string, qty: number) => void;
  onSave: (productId: string) => void;
  onPlaced: (order: PlacedOrder) => void;
  onClose: () => void;
};

export default function Bag({ shopId, lines, promos, delivery, code, placed, onCode, onQty, onSave, onPlaced, onClose }: Props) {
  const [typed, setTyped] = useState('');
  const [codeError, setCodeError] = useState('');
  const [paying, setPaying] = useState(false);

  const promo = promos.find((p) => p.code === code);
  const subtotal = lines.reduce((sum, l) => sum + l.product.priceCents * l.qty, 0);
  // Same rounding as the server, which has the final word.
  const discount = promo ? Math.round((subtotal * promo.percent) / 100) : 0;
  const itemCount = lines.reduce((sum, l) => sum + l.qty, 0);
  const goods = subtotal - discount;
  const toFree = Math.max(0, delivery.freeFromCents - goods);
  // Same rule as the server, which has the final word.
  const fee = toFree === 0 ? 0 : (delivery.tiers.find((t) => itemCount <= t.maxItems)?.cents ?? delivery.otherCents);
  const total = goods + fee;

  function applyCode(event: SyntheticEvent) {
    event.preventDefault();
    const next = typed.trim().toUpperCase();
    if (!promos.some((p) => p.code === next)) {
      setCodeError('That code is not valid.');
      return;
    }
    setCodeError('');
    setTyped('');
    onCode(next);
  }

  if (placed) {
    return (
      <div role="status" className="py-8 text-center">
        <p className="font-serif text-3xl">Thank you.</p>
        <p className="mt-3 text-muted">
          {placed.status === 'CONFIRMED'
            ? 'Your order is confirmed.'
            : 'We received your order. The seller will contact you to confirm it.'}
        </p>
        <p className="mt-6 text-sm">Order number</p>
        <p className="font-mono text-sm break-all">{placed.id}</p>
        <p className="mt-4 text-sm">Pay on delivery: <strong className="tabular-nums">{money(placed.totalCents)}</strong></p>
        <button type="button" onClick={() => { setPaying(false); onClose(); }} className="mt-8 bg-ink px-8 py-3 text-sm text-paper">
          Continue shopping
        </button>
      </div>
    );
  }

  if (lines.length === 0) return <p className="py-8 text-center text-muted">Your bag is empty.</p>;

  return (
    <>
      {paying ? (
        <button type="button" onClick={() => setPaying(false)} className="text-sm underline">← Back to bag</button>
      ) : (
        <ul className="divide-y divide-line">
          {lines.map(({ product, qty }) => (
            <li key={product.id} className="flex gap-4 py-4">
              <Photo name={product.name} src={product.photo} className="h-24 w-20 shrink-0" />
              <div className="flex-1">
                <div className="flex justify-between gap-2 text-sm">
                  <p>{product.name}</p>
                  <p className="tabular-nums">{money(product.priceCents * qty)}</p>
                </div>
                <div className="mt-3 inline-flex items-center border border-line">
                  <button type="button" className="px-3 py-1" onClick={() => onQty(product.id, qty - 1)} aria-label={`Remove one ${product.name}`}>−</button>
                  <span className="w-8 text-center text-sm tabular-nums">{qty}</span>
                  <button type="button" className="px-3 py-1 disabled:opacity-30" disabled={qty >= product.available} onClick={() => onQty(product.id, qty + 1)} aria-label={`Add one ${product.name}`}>+</button>
                </div>
                <div className="mt-2 flex gap-4 text-xs text-muted">
                  <button type="button" className="underline" onClick={() => onQty(product.id, 0)}>Remove</button>
                  <button type="button" className="underline" onClick={() => onSave(product.id)}>Save for later</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 border-t border-line pt-4">
        <div className="mb-4">
          <p className="text-sm">{toFree === 0 ? 'You have free delivery ✓' : `Add ${money(toFree)} more for free delivery`}</p>
          <progress aria-label="Progress to free delivery" max={delivery.freeFromCents} value={Math.min(goods, delivery.freeFromCents)} className="free-bar mt-2" />
        </div>
        {!paying && (promo ? (
          <p className="flex justify-between text-sm">
            <span>Code <strong>{promo.code}</strong> applied ✓</span>
            <button type="button" className="underline" onClick={() => onCode('')}>Remove code</button>
          </p>
        ) : (
          <form onSubmit={applyCode} className="flex gap-2">
            <input value={typed} onChange={(e) => setTyped(e.target.value)} maxLength={20} aria-label="Discount code" placeholder="Discount code" className="min-w-0 flex-1 border border-line bg-white px-3 py-2 text-sm" />
            <button className="border border-ink px-4 text-sm">Apply</button>
          </form>
        ))}
        {codeError && <p role="alert" className="mt-2 text-sm text-red-700">{codeError}</p>}
        <dl className="mt-4 space-y-2 text-sm tabular-nums">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(subtotal)}</dd></div>
          {discount > 0 && (
            <div className="flex justify-between text-green-800"><dt>Discount</dt><dd>−{money(discount)}</dd></div>
          )}
          <div className="flex justify-between"><dt>Delivery</dt><dd>{fee === 0 ? 'Free' : money(fee)}</dd></div>
          <div className="flex justify-between border-t border-line pt-2 text-base font-semibold"><dt>Total</dt><dd>{money(total)}</dd></div>
        </dl>
      </div>

      {paying ? (
        <Checkout
          shopId={shopId}
          items={lines.map((l) => ({ productId: l.product.id, qty: l.qty }))}
          promoCode={promo?.code}
          totalCents={total}
          onDone={(order) => { setPaying(false); onPlaced(order); }}
        />
      ) : (
        <button type="button" onClick={() => setPaying(true)} className="mt-5 w-full bg-ink py-3.5 text-sm text-paper">Checkout</button>
      )}
    </>
  );
}