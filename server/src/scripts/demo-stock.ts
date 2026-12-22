import mongoose from 'mongoose';
import { connectDb } from '../config/db.js';
import { Product } from '../models/Product.js';
import { Shop } from '../models/Shop.js';
import { createProduct, listProducts, reserveStock } from '../services/product.service.js';

await connectDb();

const stamp = Date.now();
const shopA = await Shop.create({ name: 'Demo Shop A', slug: `demo-a-${stamp}` });
const shopB = await Shop.create({ name: 'Demo Shop B', slug: `demo-b-${stamp}` });

try {
  const shoes = await createProduct(shopA.id, { name: 'Shoes', priceCents: 2500, stock: 1 });

  // Test 1: two buyers try to buy the last pair at the same moment.
  const results = await Promise.all([
    reserveStock(shopA.id, shoes.id, 1),
    reserveStock(shopA.id, shoes.id, 1),
  ]);
  const winners = results.filter(Boolean).length;
  console.log(winners === 1 ? 'PASS: only one buyer got the last pair' : `FAIL: ${winners} buyers`);

  // Test 2: shop B must not see shop A's products.
  const seenByB = await listProducts(shopB.id);
  console.log(seenByB.length === 0 ? 'PASS: shop B cannot see shop A' : 'FAIL: data leaked');
} finally {
  // Remove only the demo data created above.
  await Product.deleteMany({ shopId: { $in: [shopA._id, shopB._id] } });
  await Shop.deleteMany({ _id: { $in: [shopA._id, shopB._id] } });
  await mongoose.disconnect();
}