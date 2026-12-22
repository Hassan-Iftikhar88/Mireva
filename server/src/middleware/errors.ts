import type { ErrorRequestHandler } from 'express';
import { z } from 'zod';
import { OrderError } from '../services/order.service.js';

// One place for all errors. Internal details are logged, never sent to the visitor.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof z.ZodError) {
    const details = err.issues.map((i) => ({ field: i.path.join('.'), message: i.message }));
    res.status(400).json({ error: 'Invalid input.', details });
    return;
  }
  if (err instanceof OrderError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  if (err?.code === 11000) {
    res.status(409).json({ error: 'That already exists.' });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Invalid JSON.' });
    return;
  }
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: 'Request is too large.' });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong.' });
};