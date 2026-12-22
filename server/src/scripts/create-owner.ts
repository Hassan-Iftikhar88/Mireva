import { createInterface } from 'node:readline/promises';
import { hash } from '@node-rs/argon2';
import mongoose from 'mongoose';
import { connectDb } from '../config/db.js';
import { Shop } from '../models/Shop.js';
import { User } from '../models/User.js';
import { registerInput } from '../services/auth.service.js';

// Gives the demo store an owner. Run it only on your own computer.
const terminal = createInterface({ input: process.stdin, output: process.stdout });
const email = await terminal.question('Email: ');
const password = await terminal.question('Password (12+ characters, visible as you type): ');
terminal.close();

const input = registerInput.pick({ email: true, password: true }).safeParse({ email, password });

await connectDb();
try {
  const shop = await Shop.findOne({ slug: 'demo-store' });
  if (!input.success) {
    console.log('Invalid:', input.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', '));
  } else if (!shop) {
    console.log('Run seed-store.ts first.');
  } else if (await User.exists({ shopId: shop._id })) {
    console.log('The demo store already has an owner.');
  } else if (await User.exists({ email: input.data.email })) {
    console.log('That email is already used.');
  } else {
    const passwordHash = await hash(input.data.password);
    await User.create({ email: input.data.email, passwordHash, shopId: shop._id, role: 'owner' });
    console.log('Owner created. You can now log in.');
  }
} finally {
  await mongoose.disconnect();
}