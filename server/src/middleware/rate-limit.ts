import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';
import { redis } from '../config/redis.js';

// Sliding window: remove old entries, count the rest, then add this one if allowed.
// The script runs inside Redis as one step.
const script = `
redis.call('ZREMRANGEBYSCORE', KEYS[1], 0, ARGV[1] - ARGV[2])
if redis.call('ZCARD', KEYS[1]) >= tonumber(ARGV[3]) then return 0 end
redis.call('ZADD', KEYS[1], ARGV[1], ARGV[4])
redis.call('PEXPIRE', KEYS[1], ARGV[2])
return 1
`;

export function rateLimit(name: string, max: number, windowSeconds: number): RequestHandler {
  return async (req, res, next) => {
    const key = `rate:${name}:${req.ip}`;
    const windowMs = windowSeconds * 1000;
    const allowed = await redis.eval(script, 1, key, Date.now(), windowMs, max, randomUUID());
    if (allowed === 1) return next();
    res.set('Retry-After', String(windowSeconds));
    res.status(429).json({ error: 'Too many requests. Try again later.' });
  };
}