import { type ChangeEvent, type SyntheticEvent, useCallback, useEffect, useState } from 'react';
import { money } from '../api';
import { api, type SellerProduct } from './api';

// Makes the picture smaller before upload, and drops hidden data such as GPS location.
async function shrink(file: File) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 1000 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const paint = canvas.getContext('2d')!;
  paint.fillStyle = '#fff'; // see-through areas of a PNG become white
  paint.fillRect(0, 0, canvas.width, canvas.height);
  paint.drawImage(image, 0, 0, canvas.width, canvas.height);

  for (const quality of [0.82, 0.65, 0.5]) {
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', quality));
    if (blob && blob.size <= 390_000) return blob;
  }
  throw new Error('That picture is too detailed. Please choose another one.');
}

export default function Products() {
  const [products, setProducts] = useState<SellerProduct[]>([]);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState('');
  const [editing, setEditing] = useState<SellerProduct>(); // the product as it was when Edit was pressed
  const input = 'border border-line bg-white px-3 py-2';

  const load = useCallback(() => {
    api<SellerProduct[]>('/products')
      .then(setProducts)
      .catch((err: Error) => setError(err.message));
  }, []);

  useEffect(load, [load]);

  async function add(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setError('');
    try {
      await api('/products', 'POST', {
        name: data.get('name'),
        priceCents: Math.round(Number(data.get('price')) * 100),
        stock: Number(data.get('stock')),
      });
      form.reset();
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function save(event: SyntheticEvent<HTMLFormElement>, product: SellerProduct) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError('');
    try {
      await api(`/products/${product._id}`, 'PATCH', {
        priceCents: Math.round(Number(data.get('price')) * 100),
        stock: Number(data.get('stock')),
        stockWas: product.stock,
      });
      setEditing(undefined);
    } catch (err) {
      setError((err as Error).message);
    }
    load();
  }

  async function remove(product: SellerProduct) {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
    setError('');
    try {
      await api(`/products/${product._id}`, 'DELETE');
      load();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  async function upload(id: string, event: ChangeEvent<HTMLInputElement>) {
    const field = event.target;
    const file = field.files?.[0];
    if (!file) return;
    setError('');
    setUploading(id);
    try {
      const picture = await shrink(file).catch(() => {
        throw new Error('Could not read that picture. Please use a JPG, PNG or WebP file.');
      });
      await api(`/products/${id}/photo`, 'PUT', picture);
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUploading('');
      field.value = ''; // lets the same file be chosen again
    }
  }

  return (
    <section className="mt-10">
      <h2 className="font-serif text-2xl">Products</h2>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      <ul className="mt-3 divide-y divide-line border border-line bg-white">
        {products.length === 0 && <li className="p-4 text-muted">No products yet.</li>}
        {products.map((p) => (
          <li key={p._id} className="flex flex-wrap items-center gap-4 p-3">
            {p.photoVersion ? (
              <img src={`/api/products/${p._id}/photo?v=${p.photoVersion}`} alt={p.name} className="h-16 w-14 shrink-0 object-cover" />
            ) : (
              <div className="grid h-16 w-14 shrink-0 place-items-center bg-paper text-xs text-muted">No photo</div>
            )}
            <div className="min-w-36 flex-1">
              <p>{p.name}</p>
              <p className={`text-sm ${p.stock <= 5 ? 'text-red-700' : 'text-muted'}`}>
                {money(p.priceCents)} · {p.stock} in stock{p.stock <= 5 && ' (low)'}
              </p>
            </div>
            <label className="cursor-pointer border border-ink px-3 py-2 text-sm focus-within:outline-2">
              {uploading === p._id ? 'Uploading...' : p.photoVersion ? 'Change photo' : 'Add photo'}
              <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading !== ''} onChange={(e) => upload(p._id, e)} />
            </label>
            <button type="button" onClick={() => { setError(''); setEditing(p); }} aria-label={`Edit ${p.name}`} className="text-sm underline">
              Edit
            </button>
            <button type="button" onClick={() => remove(p)} aria-label={`Delete ${p.name}`} className="text-sm text-red-700 underline">
              Delete
            </button>
            {editing?._id === p._id && (
              <form onSubmit={(e) => save(e, editing)} className="flex w-full flex-wrap items-end gap-3 border-t border-line pt-3 text-sm">
                <label>
                  Price ($)
                  <input name="price" type="number" min="0.01" step="0.01" required defaultValue={(editing.priceCents / 100).toFixed(2)} className={`${input} mt-1 block w-32`} />
                </label>
                <label>
                  Stock
                  <input name="stock" type="number" min="0" step="1" required defaultValue={editing.stock} className={`${input} mt-1 block w-28`} />
                </label>
                <button className="bg-ink px-5 py-2.5 text-paper">Save</button>
                <button type="button" className="border border-ink px-5 py-2.5" onClick={() => { setError(''); setEditing(undefined); load(); }}>
                  Cancel
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="mt-4 flex flex-wrap gap-2">
        <input name="name" required placeholder="Product name" aria-label="Product name" className={input} />
        <input name="price" type="number" min="0.01" step="0.01" required placeholder="Price ($)" aria-label="Price in dollars" className={`${input} w-32`} />
        <input name="stock" type="number" min="0" step="1" required placeholder="Stock" aria-label="Stock" className={`${input} w-28`} />
        <button className="bg-ink px-5 py-2 text-paper">Add product</button>
      </form>
    </section>
  );
}