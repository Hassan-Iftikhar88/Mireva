import { createHash } from 'node:crypto';
import mongoose, { isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { deliveryFee } from '../config/delivery.js';
import { findPromo } from '../config/promos.js';
import { Order, type OrderStatus } from '../models/Order.js';
import { Product } from '../models/Product.js';
import { reserveStock } from './product.service.js';
import { scoreRisk } from './risk.service.js';

const objectId = z.string().regex(/^[a-f0-9]{24}$/i, 'invalid id');

export const orderInput = z.strictObject({
  shopId: objectId,
  customerName: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^\+[1-9]\d{9,14}$/, 'use the form +923001234567'),
  address: z.string().trim().min(10).max(300),
  promoCode: z.string().trim().toUpperCase().max(20).optional(),
  // Only product and quantity are accepted. Prices always come from the database.
  items: z
    .array(z.strictObject({ productId: objectId, qty: z.number().int().positive().max(100) }))
    .min(1)
    .max(20),
});

export class OrderError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function findRepeat(shopId: string, idempotencyKey: string, requestHash: string) {
  const order = await Order.findOne({ shopId, idempotencyKey }).lean();
  if (order && order.requestHash !== requestHash) {
    throw new OrderError(422, 'This Idempotency-Key was already used for a different order.');
  }
  return order;
}

export async function placeOrder(input: z.infer<typeof orderInput>, idempotencyKey: string) {
  const { shopId, phone, address } = input;
  const requestHash = createHash('sha256').update(JSON.stringify(input)).digest('hex');

  const repeat = await findRepeat(shopId, idempotencyKey, requestHash);
  if (repeat) return { order: repeat, repeated: true };

  const promo = input.promoCode ? findPromo(input.promoCode) : undefined;
  if (input.promoCode && !promo) throw new OrderError(422, 'That discount code is not valid.');

  try {
    // All or nothing: if any step fails, the stock goes back automatically.
    const order = await mongoose.connection.transaction(async (session) => {
      const items = [];
      for (const { productId, qty } of input.items) {
        const product = await reserveStock(shopId, productId, qty, session);
        if (!product) throw new OrderError(409, 'An item is out of stock or unavailable.');
        items.push({ productId, qty, name: product.name, priceCents: product.priceCents });
      }
      const subtotalCents = items.reduce((sum, i) => sum + i.priceCents * i.qty, 0);
      const discountCents = promo ? Math.round((subtotalCents * promo.percent) / 100) : 0;
      const itemCount = items.reduce((sum, i) => sum + i.qty, 0);
      const deliveryCents = deliveryFee(subtotalCents - discountCents, itemCount);
      const totalCents = subtotalCents - discountCents + deliveryCents;

      // One query at a time: queries in a transaction must not run in parallel.
      const history = { shopId, phone };
      const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const pastOrders = await Order.countDocuments(history).session(session);
      const pastFailed = await Order.countDocuments({
        ...history,
        status: { $in: ['CANCELLED', 'RETURNED'] },
      }).session(session);
      const ordersLastDay = await Order.countDocuments({
        ...history,
        createdAt: { $gte: dayAgo },
      }).session(session);

      // The fraud check uses the price before discount, so a code cannot lower the risk.
      const risk = scoreRisk({ totalCents: subtotalCents, address, pastOrders, pastFailed, ordersLastDay });
      const created = new Order({
        ...input,
        items,
        totalCents,
        discountCents,
        deliveryCents,
        idempotencyKey,
        requestHash,
        status: risk.needsConfirmation ? 'AWAITING_CONFIRMATION' : 'CONFIRMED',
        riskScore: risk.score,
        riskReasons: risk.reasons,
      });
      await created.save({ session });
      return created.toObject();
    });
    return { order, repeated: false };
  } catch (err) {
    // An identical request may have been saved while this one was running.
    const saved = await findRepeat(shopId, idempotencyKey, requestHash);
    if (saved) return { order: saved, repeated: true };
    throw err;
  }
}

export async function listOrders(shopId: string) {
  return Order.find({ shopId }, { idempotencyKey: 0, requestHash: 0 })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();
}

// Which status may change into which.
const allowedFrom: Record<'CONFIRMED' | 'CANCELLED' | 'RETURNED', OrderStatus[]> = {
  CONFIRMED: ['AWAITING_CONFIRMATION'],
  CANCELLED: ['AWAITING_CONFIRMATION', 'CONFIRMED'],
  RETURNED: ['CONFIRMED'],
};

export async function changeStatus(
  shopId: string,
  orderId: string,
  status: keyof typeof allowedFrom,
) {
  if (!isValidObjectId(orderId)) throw new OrderError(404, 'Order not found.');

  return mongoose.connection.transaction(async (session) => {
    const order = await Order.findOneAndUpdate(
      { _id: orderId, shopId, status: { $in: allowedFrom[status] } },
      { $set: { status } },
      { returnDocument: 'after', session },
    ).lean();
    if (!order) throw new OrderError(409, 'This order cannot be changed that way.');

    // Cancelled or returned items go back on the shelf.
    if (status !== 'CONFIRMED') {
      for (const item of order.items) {
        await Product.updateOne(
          { _id: item.productId, shopId },
          { $inc: { stock: item.qty } },
          { session },
        );
      }
    }
    return { id: String(order._id), status: order.status };
  });
}