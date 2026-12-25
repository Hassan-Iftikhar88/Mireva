import mongoose from 'mongoose';
import { connectDb } from '../config/db.js';
import { Shop } from '../models/Shop.js';

await connectDb();
const result = await Shop.updateOne({ slug: 'demo-store' }, { $set: { name: 'Mireva', slug: 'mireva' } });
console.log(result.modifiedCount ? 'Store renamed to Mireva.' : 'Nothing to rename.');
await mongoose.disconnect();