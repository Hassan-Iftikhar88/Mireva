import { randomBytes } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Shop } from '../models/Shop.js';
import { User } from '../models/User.js';
import type { Session } from './token.service.js';

const email = z.string().trim().toLowerCase().pipe(z.email().max(200));

export const registerInput = z.strictObject({
  shopName: z.string().trim().min(2).max(80),
  email,
  password: z.string().min(12, 'must be at least 12 characters').max(128),
});

export const loginInput = z.strictObject({ email, password: z.string().min(1).max(128) });

// Used when an email does not exist, so both failures take about the same time.
const dummyHash = await hash(randomBytes(16).toString('hex'));

export async function register(input: z.infer<typeof registerInput>): Promise<Session> {
  const passwordHash = await hash(input.password);
  const slug = `shop-${randomBytes(6).toString('hex')}`;

  // A transaction: the shop and its owner are both saved, or neither is.
  return mongoose.connection.transaction(async (dbSession) => {
    const shop = new Shop({ name: input.shopName, slug });
    await shop.save({ session: dbSession });
    const user = new User({ email: input.email, passwordHash, shopId: shop._id, role: 'owner' });
    await user.save({ session: dbSession });
    return { userId: user.id as string, shopId: shop.id as string, role: 'owner' as const };
  });
}

export async function login(input: z.infer<typeof loginInput>): Promise<Session | null> {
  const user = await User.findOne({ email: input.email }).lean();
  const correct = await verify(user?.passwordHash ?? dummyHash, input.password);
  if (!user || !correct) return null;
  return { userId: String(user._id), shopId: String(user.shopId), role: user.role };
}