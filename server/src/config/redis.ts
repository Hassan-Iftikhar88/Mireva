import { Redis } from 'ioredis';
import { env } from './env.js';

export const redis = new Redis(env.REDIS_URL, { maxRetriesPerRequest: 1 });

redis.on('error', (err) => console.error('Redis error:', err.message));

export async function isRedisUp() {
  try {
    return (await redis.ping()) === 'PONG';
  } catch {
    return false;
  }
}