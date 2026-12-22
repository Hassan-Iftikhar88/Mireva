import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { Shop } from '../models/Shop.js';
import type { Session } from '../services/token.service.js';

export const meRoutes = Router();

// The logged-in seller's own shop.
meRoutes.get('/shop', requireAuth, async (_req, res) => {
  const { shopId } = res.locals.session as Session;
  const shop = await Shop.findById(shopId).lean();
  if (!shop) {
    res.status(404).json({ error: 'Shop not found.' });
    return;
  }
  res.json({ name: shop.name, slug: shop.slug });
});