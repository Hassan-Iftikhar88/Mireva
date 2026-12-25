import express, { Router } from 'express';
import { isValidObjectId } from 'mongoose';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rate-limit.js';
import { Photo } from '../models/Photo.js';
import { Product } from '../models/Product.js';
import { createProduct, listProducts, updateProduct } from '../services/product.service.js';
import type { Session } from '../services/token.service.js';

export const productRoutes = Router();

// Public: shoppers must see photos without logging in. Keep this above requireAuth.
productRoutes.get('/:id/photo', rateLimit('photo', 600, 60), async (req, res) => {
  const id = String(req.params.id);
  const photo = isValidObjectId(id) ? await Photo.findOne({ productId: id }) : null;
  if (!photo) {
    res.status(404).json({ error: 'Photo not found.' });
    return;
  }
  // The address changes when the photo changes, so browsers may keep it for a long time.
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type('image/jpeg').send(photo.data);
});

productRoutes.use(requireAuth);

// The shop always comes from the login token, never from what the visitor sends.
productRoutes.get('/', async (_req, res) => {
  const { shopId } = res.locals.session as Session;
  res.json(await listProducts(shopId));
});

productRoutes.post('/', requireRole('owner'), async (req, res) => {
  const { shopId } = res.locals.session as Session;
  res.status(201).json(await createProduct(shopId, req.body));
});

productRoutes.patch('/:id', requireRole('owner'), async (req, res) => {
  const { shopId } = res.locals.session as Session;
  if (!(await updateProduct(shopId, String(req.params.id), req.body))) {
    res.status(409).json({ error: 'The stock has changed. Press Cancel, refresh the page and try again.' });
    return;
  }
  res.status(204).end();
});

// A real JPEG starts and ends with these bytes. The file name is never trusted.
const isJpeg = (data: Buffer) =>
  data.length > 4 && data.readUInt16BE(0) === 0xffd8 && data.readUInt16BE(data.length - 2) === 0xffd9;

productRoutes.put(
  '/:id/photo',
  requireRole('owner'),
  rateLimit('photo-upload', 30, 60),
  express.raw({ type: 'image/jpeg', limit: '400kb' }),
  async (req, res) => {
    const { shopId } = res.locals.session as Session;
    const productId = String(req.params.id);
    const data: unknown = req.body;
    if (!Buffer.isBuffer(data) || !isJpeg(data)) {
      res.status(400).json({ error: 'Please send a JPG picture.' });
      return;
    }
    // Both ids are checked, so a seller can only change their own products.
    const owned = isValidObjectId(productId) && (await Product.exists({ _id: productId, shopId }));
    if (!owned) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    await Photo.updateOne({ shopId, productId }, { $set: { data } }, { upsert: true });
    await Product.updateOne({ _id: productId, shopId }, { $inc: { photoVersion: 1 } });
    res.status(204).end();
  },
);

// Past orders keep their own copy of the name and price, so they are not affected.
productRoutes.delete('/:id', requireRole('owner'), async (req, res) => {
  const { shopId } = res.locals.session as Session;
  const productId = String(req.params.id);
  // The shop id is part of the search, so a seller can only delete their own products.
  const gone = isValidObjectId(productId) && (await Product.findOneAndDelete({ _id: productId, shopId }));
  if (!gone) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  await Photo.deleteOne({ shopId, productId });
  res.status(204).end();
});