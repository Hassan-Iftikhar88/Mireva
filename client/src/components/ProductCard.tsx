import { useState } from 'react';
import { money, type Product } from '../api';

// Put photos in client/public/products/, named after the product:
// "Running Shoes" -> running-shoes.jpg
const photoUrl = (name: string) =>
  `/products/${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}.jpg`;

type PhotoProps = { name: string; src?: string; className?: string };

// Shows the uploaded photo, or else the file in public/products, or else a letter.
export function Photo({ name, src = photoUrl(name), className = '' }: PhotoProps) {
  const [broken, setBroken] = useState('');
  const failed = broken === src;
  return (
    <div className={`grid place-items-center overflow-hidden bg-gradient-to-br from-[#efeae4] to-[#d8cfc4] ${className}`}>
      {failed ? (
        <span role="img" aria-label={name} className="font-serif text-4xl text-accent">{name.charAt(0)}</span>
      ) : (
        <img
          src={src}
          alt={name}
          loading="lazy"
          onError={() => setBroken(src)}
          className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
        />
      )}
    </div>
  );
}

type Props = {
  product: Product;
  inBag: number;
  wished: boolean;
  onAdd: () => void;
  onWish: () => void;
};

export default function ProductCard({ product, inBag, wished, onAdd, onWish }: Props) {
  const soldOut = product.available === 0;
  const atLimit = !soldOut && inBag >= product.available;

  return (
    <li className="rise group flex flex-col">
      <div className="relative">
        <Photo name={product.name} src={product.photo} className="aspect-[4/5]" />
        {(soldOut || product.available <= 3) && (
          <span className="absolute top-3 left-3 bg-white px-3 py-1 text-xs tracking-wide uppercase">
            {soldOut ? 'Sold out' : `Only ${product.available} left`}
          </span>
        )}
        <button
          type="button"
          onClick={onWish}
          aria-pressed={wished}
          aria-label={`Save ${product.name} to wishlist`}
          className="absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-white text-lg transition hover:scale-110"
        >
          {wished ? '♥' : '♡'}
        </button>
      </div>
      <h3 className="mt-4 text-sm">{product.name}</h3>
      <p className="mt-1 mb-3 font-medium tabular-nums">{money(product.priceCents)}</p>
      <button
        type="button"
        onClick={onAdd}
        disabled={soldOut || atLimit}
        aria-label={`Add ${product.name} to bag`}
        className="mt-auto border border-ink py-2.5 text-sm transition hover:bg-ink hover:text-paper disabled:border-line disabled:text-muted disabled:hover:bg-transparent"
      >
        {soldOut ? 'Sold out' : atLimit ? 'All in your bag' : inBag > 0 ? `Add another (${inBag} in bag)` : 'Add to bag'}
      </button>
    </li>
  );
}