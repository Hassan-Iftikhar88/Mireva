import mongoose from 'mongoose';
import { connectDb } from '../config/db.js';
import { Product } from '../models/Product.js';
import { Shop } from '../models/Shop.js';

await connectDb();

let shop = await Shop.findOne({ slug: 'demo-store' });
if (shop) {
  console.log('The demo store already exists.');
} else {
  shop = await Shop.create({ name: 'Mireva Demo Store', slug: 'demo-store' });
  await Product.create([
    { shopId: shop._id, name: 'Running Shoes', priceCents: 4500, stock: 12 },
    { shopId: shop._id, name: 'Cotton T-Shirt', priceCents: 1200, stock: 30 },
    { shopId: shop._id, name: 'Leather Wallet', priceCents: 2000, stock: 3 },
    { shopId: shop._id, name: 'Smart Watch', priceCents: 11000, stock: 5 },
  ]);
  console.log('Demo store created with 4 products.');
}

await mongoose.disconnect();