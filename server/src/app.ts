import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { isDbUp } from './config/db.js';
import { isRedisUp } from './config/redis.js';
import { errorHandler } from './middleware/errors.js';
import { authRoutes } from './routes/auth.routes.js';
import { chatRoutes } from './routes/chat.routes.js';
import { meRoutes } from './routes/me.routes.js';
import { orderRoutes } from './routes/order.routes.js';
import { productRoutes } from './routes/product.routes.js';
import { shopRoutes } from './routes/shop.routes.js';

export const app = express();

const isLive = process.env.NODE_ENV === 'production';
// The host puts a proxy in front of the app; this reads the visitor's address from it.
if (isLive) app.set('trust proxy', 1);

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

// Live server only: Express also serves the built React pages.
if (isLive) {
  const site = fileURLToPath(new URL('../../client/dist', import.meta.url));
  app.use(express.static(site));
  app.use((req, res, next) => {
    if (req.method !== 'GET' || req.path.startsWith('/api')) return next();
    res.sendFile('index.html', { root: site });
  });
}

app.use(errorHandler); // must stay last