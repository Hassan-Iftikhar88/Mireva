import { model, Schema } from 'mongoose';

const productSchema = new Schema(
  {
    shopId: { type: Schema.Types.ObjectId, ref: 'Shop', required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    // Money is stored in US cents as a whole number: $15.00 = 1500.
    priceCents: { type: Number, required: true, min: 1 },
    stock: { type: Number, required: true, min: 0 },
    photoVersion: { type: Number, default: 0 }, // 0 means no uploaded photo
  },
  { timestamps: true },
);

// Makes "all products of one shop" fast.
productSchema.index({ shopId: 1 });

export const Product = model('Product', productSchema);