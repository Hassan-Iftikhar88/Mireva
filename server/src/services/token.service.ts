import { createHash, randomBytes } from 'node:crypto';
import { jwtVerify, SignJWT } from 'jose';
import { env } from '../config/env.js';
import { redis } from '../config/redis.js';

const secret = new TextEncoder().encode(env.JWT_SECRET);
export const REFRESH_SECONDS = 7 * 24 * 60 * 60;

export type Session = { userId: string; shopId: string; role: 'owner' | 'staff' };

// Short-lived token that proves who is calling.
export function createAccessToken(session: Session) {
  return new SignJWT({ shopId: session.shopId, role: session.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(session.userId)
    .setIssuedAt()
    .setExpirationTime('15m')
    .sign(secret);
}

export async function readAccessToken(token: string): Promise<Session> {
  const { payload } = await jwtVerify(token, secret, { algorithms: ['HS256'] });
  return {
    userId: String(payload.sub),
    shopId: String(payload.shopId),
    role: payload.role === 'owner' ? 'owner' : 'staff',
  };
}

// Only a fingerprint of the refresh token is stored, never the token itself.
const keyFor = (token: string) => `refresh:${createHash('sha256').update(token).digest('hex')}`;

export async function createRefreshToken(session: Session) {
  const token = randomBytes(32).toString('base64url');
  await redis.set(keyFor(token), JSON.stringify(session), 'EX', REFRESH_SECONDS);
  return token;
}

// Reads and deletes in one step, so each refresh token works only once.
export async function useRefreshToken(token: string): Promise<Session | null> {
  const value = await redis.getdel(keyFor(token));
  return value ? (JSON.parse(value) as Session) : null;
}