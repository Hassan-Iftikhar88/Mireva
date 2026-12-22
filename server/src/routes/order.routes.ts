import { Router } from 'express';
import { z } from 'zod';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { changeStatus, listOrders, orderInput, placeOrder } from '../services/order.service.js';
import type { Session } from '../services/token.service.js';

export const orderRoutes = Router();

const keyFormat = z.uuid();
const statusInput = z.strictObject({ status: z.enum(['CONFIRMED', 'CANCELLED', 'RETURNED']) });

// Public: customers order without an account.
orderRoutes.post('/', rateLimit('orders', 10, 60), async (req, res) => {
  const key = keyFormat.safeParse(req.get('Idempotency-Key'));
  if (!key.success) {
    res.status(400).json({ error: 'An Idempotency-Key header (UUID) is required.' });
    return;
  }
  const { order, repeated } = await placeOrder(orderInput.parse(req.body), key.data);
  // The risk score is private to the seller, so it is not sent to the customer.
  res
    .status(repeated ? 200 : 201)
    .json({ id: String(order._id), status: order.status, totalCents: order.totalCents });
});

orderRoutes.get('/', requireAuth, async (_req, res) => {
  const { shopId } = res.locals.session as Session;
  res.json(await listOrders(shopId));
});

orderRoutes.patch('/:id', requireAuth, requireRole('owner'), async (req, res) => {
  const { shopId } = res.locals.session as Session;
  const { status } = statusInput.parse(req.body);
  res.json(await changeStatus(shopId, String(req.params.id), status));
});