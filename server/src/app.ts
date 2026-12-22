import express from 'express';
import helmet from 'helmet';
import { isDbUp } from './config/db.js';
import { isRedisUp } from './config/redis.js';

export const app = express();

app.use(helmet()); // adds security headers
app.use(express.json({ limit: '100kb' })); // reads JSON, rejects huge bodies

app.get('/api/health', async (_req, res) => {
  const db = isDbUp();
  const redis = await isRedisUp();
  const ok = db && redis;
  res.status(ok ? 200 : 503).json({ ok, db, redis });
});