import { model, Schema } from 'mongoose';

export const orderStatuses = ['AWAITING_CONFIRMATION', 'CONFIRMED', 'CANCELLED', 'RETURNED'] as const;
export type OrderStatus = (typeof orderStatuses)[number];

const itemSchema = new Schema(
  {
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    priceCents: { type: Number, required: true },
    qty: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const orderSchema = new Schema(
  {
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true },
    idempotencyKey: { type: String, required: true },
    requestHash: { type: String, required: true },
    customerName: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    items: { type: [itemSchema], required: true },
    totalCents: { type: Number, required: true }, // what the customer pays: goods - discount + delivery
    deliveryCents: { type: Number, default: 0 },
    discountCents: { type: Number, default: 0 },
    promoCode: { type: String },
    status: { type: String, enum: orderStatuses, required: true },
    riskScore: { type: Number, required: true },
    riskReasons: { type: [String], default: [] },
  },
  { timestamps: true },
);

// The database itself refuses a second order with the same key.
orderSchema.index({ shopId: 1, idempotencyKey: 1 }, { unique: true });
orderSchema.index({ shopId: 1, phone: 1 });

export const Order = model('Order', orderSchema);