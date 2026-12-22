import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { createProduct, listProducts } from '../services/product.service.js';
import type { Session } from '../services/token.service.js';

export const productRoutes = Router();

productRoutes.use(requireAuth);

// The shop always comes from the login token, never from what the visitor sends.
productRoutes.get('/', async (_req, res) => {
  const { shopId } = res.locals.session as Session;
  res.json(await listProducts(shopId));
});

productRoutes.post('/', requireRole('owner'), async (req, res) => {
  const { shopId } = res.locals.session as Session;
  res.status(201).json(await createProduct(shopId, req.body));
});