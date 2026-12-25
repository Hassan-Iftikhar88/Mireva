import { type ClientSession, isValidObjectId } from 'mongoose';
import { z } from 'zod';
import { Product } from '../models/Product.js';

const newProduct = z.strictObject({
  name: z.string().trim().min(1).max(120),
  priceCents: z.number().int().positive(),
  stock: z.number().int().min(0),
});

const quantity = z.number().int().positive().max(100);

// Every function asks for shopId first, so one shop cannot touch another's data.

export async function createProduct(shopId: string, input: unknown) {
  const data = newProduct.parse(input);
  return Product.create({ ...data, shopId });
}

export async function listProducts(shopId: string) {
  return Product.find({ shopId }).lean();
}

const productChange = z.strictObject({
  priceCents: z.number().int().positive(),
  stock: z.number().int().min(0),
  stockWas: z.number().int().min(0), // the stock the seller was looking at
});

// Returns false if nothing matched: not this shop's product, or the stock changed meanwhile.
export async function updateProduct(shopId: string, productId: string, input: unknown) {
  const { priceCents, stock, stockWas } = productChange.parse(input);
  if (!isValidObjectId(productId)) return false;

  // The old stock is part of the search, so an order placed meanwhile is not overwritten.
  const result = await Product.updateOne(
    { _id: productId, shopId, stock: stockWas },
    { $set: { priceCents, stock } },
  );
  return result.matchedCount === 1;
}

// Returns the updated product, or null if there is not enough stock.
export async function reserveStock(
  shopId: string,
  productId: string,
  qty: number,
  session?: ClientSession,
) {
  const amount = quantity.parse(qty);
  if (!isValidObjectId(productId)) return null;

  // Checking and reducing happen in ONE step, so two buyers cannot take the same item.
  return Product.findOneAndUpdate(
    { _id: productId, shopId, stock: { $gte: amount } },
    { $inc: { stock: -amount } },
    { returnDocument: 'after', session },
  ).lean();
}