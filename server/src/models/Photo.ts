import { model, Schema } from 'mongoose';

// Photos live in their own collection, so loading products stays fast.
const photoSchema = new Schema(
  {
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true },
);

// One photo per product.
photoSchema.index({ productId: 1 }, { unique: true });

export const Photo = model('Photo', photoSchema);