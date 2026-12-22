import { type Response, Router } from 'express';
import { rateLimit } from '../middleware/rate-limit.js';
import { login, loginInput, register, registerInput } from '../services/auth.service.js';
import {
  createAccessToken,
  createRefreshToken,
  REFRESH_SECONDS,
  type Session,
  useRefreshToken,
} from '../services/token.service.js';

export const authRoutes = Router();

const cookieOptions = {
  httpOnly: true, // page scripts cannot read it
  sameSite: 'strict' as const, // not sent from other websites
  secure: process.env.NODE_ENV === 'production', // HTTPS only when live
  path: '/api/auth',
};

async function startSession(res: Response, session: Session, status = 200) {
  const refreshToken = await createRefreshToken(session);
  res.cookie('refresh', refreshToken, { ...cookieOptions, maxAge: REFRESH_SECONDS * 1000 });
  res.status(status).json({ accessToken: await createAccessToken(session), role: session.role });
}

authRoutes.post('/register', rateLimit('register', 5, 3600), async (req, res) => {
  await startSession(res, await register(registerInput.parse(req.body)), 201);
});

authRoutes.post('/login', rateLimit('login', 5, 60), async (req, res) => {
  const session = await login(loginInput.parse(req.body));
  if (!session) {
    res.status(401).json({ error: 'Wrong email or password.' });
    return;
  }
  await startSession(res, session);
});

authRoutes.post('/refresh', rateLimit('refresh', 30, 60), async (req, res) => {
  const token: unknown = req.cookies?.refresh;
  const session = typeof token === 'string' ? await useRefreshToken(token) : null;
  if (!session) {
    res.status(401).json({ error: 'Please log in.' });
    return;
  }
  await startSession(res, session);
});

authRoutes.post('/logout', async (req, res) => {
  const token: unknown = req.cookies?.refresh;
  if (typeof token === 'string') await useRefreshToken(token);
  res.clearCookie('refresh', cookieOptions).status(204).end();
});