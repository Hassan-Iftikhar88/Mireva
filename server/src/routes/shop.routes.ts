import { Router } from 'express';
import { z } from 'zod';
import { delivery } from '../config/delivery.js';
import { promos } from '../config/promos.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { Product } from '../models/Product.js';
import { Shop } from '../models/Shop.js';

export const shopRoutes = Router();

const slugFormat = z.string().regex(/^[a-z0-9-]{3,60}$/);

// Public: what any visitor may see about one shop. Nothing private is returned.
shopRoutes.get('/:slug', rateLimit('shop', 60, 60), async (req, res) => {
  const slug = slugFormat.safeParse(req.params.slug);
  const shop = slug.success ? await Shop.findOne({ slug: slug.data }).lean() : null;
  if (!shop) {
    res.status(404).json({ error: 'Shop not found.' });
    return;
  }
  const products = await Product.find({ shopId: shop._id }, { name: 1, priceCents: 1, stock: 1, photoVersion: 1 })
    .limit(100)
    .lean();

  res.json({
    id: String(shop._id),
    name: shop.name,
    promos,
    delivery,
    products: products.map((p) => ({
      id: String(p._id),
      name: p.name,
      priceCents: p.priceCents,
      available: Math.min(p.stock, 10), // do not reveal the full stock level
      photo: p.photoVersion ? `/api/products/${String(p._id)}/photo?v=${p.photoVersion}` : undefined,
    })),
  });
});