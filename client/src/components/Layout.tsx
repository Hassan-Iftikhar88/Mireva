import { useState } from 'react';
import { money, type Promo } from '../api';
import { brand, hero, promises } from '../config';

export function AnnouncementBar({ promos, freeFromCents }: { promos: Promo[]; freeFromCents: number }) {
  const messages = [
    ...promos.map((p) => `${p.percent}% off your order with code ${p.code}`),
    `Free delivery on orders from ${money(freeFromCents)}`,
    'Cash on Delivery: pay when it arrives',
    'No account needed to order',
  ];
  return (
    <div className="overflow-hidden bg-ink py-2 text-xs tracking-[0.2em] text-paper uppercase">
      <div className="marquee">
        {[0, 1].map((copy) => (
          <ul key={copy} aria-hidden={copy === 1} className="flex shrink-0">
            {/* Repeated so that a wide screen is never left half empty. */}
            {[...messages, ...messages].map((message, i) => (
              <li key={i} className="px-10 whitespace-nowrap">{message}</li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

type HeaderProps = {
  bagCount: number;
  wishCount: number;
  onSearch: () => void;
  onBag: () => void;
  onWishlist: () => void;
};

export function Header({ bagCount, wishCount, onSearch, onBag, onWishlist }: HeaderProps) {
  const link = 'rounded-full px-2 py-2 text-sm transition hover:text-accent sm:px-3';
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-8">
        <a href="#top" className="font-serif text-xl tracking-[0.2em] sm:text-2xl sm:tracking-[0.3em]">{brand}</a>
        <nav aria-label="Main" className="hidden gap-2 md:flex">
          <a className={link} href="#shop">Shop</a>
          <a className={link} href="#offer">Offers</a>
          <a className={link} href="#promise">Why us</a>
        </nav>
        <div className="flex items-center">
          <button type="button" className={link} onClick={onSearch}>Search</button>
          <button type="button" className={link} onClick={onWishlist} aria-label={`Wishlist, ${wishCount} saved`}>
            ♡ {wishCount}
          </button>
          <button type="button" onClick={onBag} className="rounded-full bg-ink px-4 py-2 text-sm whitespace-nowrap text-paper">
            Bag · {bagCount}
          </button>
        </div>
      </div>
    </header>
  );
}

export function Hero() {
  // Put a photo at client/public/hero.jpg. Until then a warm gradient is shown.
  const [hasPhoto, setHasPhoto] = useState(true);
  return (
    <section className="relative flex min-h-[70vh] items-end overflow-hidden bg-gradient-to-br from-[#8c7a6b] via-[#4a4039] to-ink">
      {hasPhoto && (
        <img src="/hero.jpg" alt="" onError={() => setHasPhoto(false)} className="absolute inset-0 h-full w-full object-cover object-[68%_center] sm:object-[center_20%]" />
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent max-sm:from-black/80 max-sm:via-black/55" />
      <div className="rise relative mx-auto w-full max-w-7xl px-4 py-14 text-white sm:px-8 sm:py-20">
        <p className="text-xs tracking-[0.3em] uppercase">{hero.eyebrow}</p>
        <h1 className="mt-4 max-w-2xl font-serif text-5xl leading-tight sm:text-7xl">{hero.title}</h1>
        <p className="mt-5 max-w-md text-white/85">{hero.text}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#shop" className="bg-white px-8 py-3 text-sm font-medium text-ink transition hover:bg-paper/80">Shop the collection</a>
          <a href="#promise" className="border border-white/70 px-8 py-3 text-sm font-medium transition hover:bg-white/10">Why shop here</a>
        </div>
      </div>
    </section>
  );
}

export function PromiseStrip() {
  return (
    <section id="promise" aria-label="Why shop with us" className="scroll-mt-20 border-b border-line bg-white">
      <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-8 lg:grid-cols-4">
        {promises.map((p) => (
          <li key={p.title}>
            <p className="font-serif text-lg">{p.title}</p>
            <p className="mt-1 text-sm text-muted">{p.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function OfferBanner({ promo, applied, onApply }: { promo: Promo; applied: boolean; onApply: () => void }) {
  return (
    <section id="offer" className="mt-20 scroll-mt-20 bg-[#eee8e1] px-6 py-14 text-center">
      <p className="text-xs tracking-[0.3em] text-muted uppercase">Limited offer</p>
      <h2 className="mt-3 font-serif text-4xl sm:text-5xl">{promo.percent}% off your order</h2>
      <p className="mt-3 text-muted">
        Use code <strong className="tracking-widest text-ink">{promo.code}</strong> in your bag.
      </p>
      <button type="button" onClick={onApply} disabled={applied} className="mt-6 bg-ink px-8 py-3 text-sm text-paper disabled:opacity-60">
        {applied ? 'Code added to your bag ✓' : 'Add code to my bag'}
      </button>
    </section>
  );
}

const year = new Date().getFullYear();

export function Footer() {
  return (
    <footer className="mt-24 bg-ink px-4 py-12 text-paper sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6">
        <div>
          <p className="font-serif text-2xl tracking-[0.3em]">{brand}</p>
          <p className="mt-2 text-sm text-paper/70">Cash on Delivery · Guest checkout</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-6 text-sm text-paper/70">
          <a href="#shop">Shop</a>
          <a href="/delivery">Delivery</a>
          <a href="/returns">Returns</a>
          <a href="mailto:buy.mireva@gmail.com">Contact</a>
          <a href="#top">Back to top</a>
        </nav>
        <p className="w-full border-t border-white/15 pt-6 text-xs text-paper/60">
          © {year} {brand}
        </p>
      </div>
    </footer>
  );
}