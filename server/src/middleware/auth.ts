import type { RequestHandler } from 'express';
import { readAccessToken, type Session } from '../services/token.service.js';

export const requireAuth: RequestHandler = async (req, res, next) => {
  const [type, token] = (req.headers.authorization ?? '').split(' ');
  if (type !== 'Bearer' || !token) {
    res.status(401).json({ error: 'Please log in.' });
    return;
  }
  try {
    res.locals.session = await readAccessToken(token);
  } catch {
    res.status(401).json({ error: 'Your login has expired. Please log in again.' });
    return;
  }
  next();
};

export function requireRole(...roles: Session['role'][]): RequestHandler {
  return (_req, res, next) => {
    const session = res.locals.session as Session;
    if (!roles.includes(session.role)) {
      res.status(403).json({ error: 'You are not allowed to do this.' });
      return;
    }
    next();
  };
}