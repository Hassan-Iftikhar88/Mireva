import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { isDbUp } from './config/db.js';
import { isRedisUp } from './config/redis.js';
import { errorHandler } from './middleware/errors.js';
import { authRoutes } from './routes/auth.routes.js';
import { orderRoutes } from './routes/order.routes.js';
import { productRoutes } from './routes/product.routes.js';
import { shopRoutes } from './routes/shop.routes.js';
import { meRoutes } from './routes/me.routes.js';
import { chatRoutes } from './routes/chat.routes.js';

export const app = express();

app.use(helmet()); // adds security headers
app.use(express.json({ limit: '100kb' })); // reads JSON, rejects huge bodies
app.use(cookieParser());

app.get('/api/health', async (_req, res) => {
  const db = isDbUp();
  const redis = await isRedisUp();
  const ok = db && redis;
  res.status(ok ? 200 : 503).json({ ok, db, redis });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/me', meRoutes);
app.use('/api/chat', chatRoutes);

app.use(errorHandler); // must stay last