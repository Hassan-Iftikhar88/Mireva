import { Router } from 'express';
import { rateLimit } from '../middleware/rate-limit.js';
import { answer, chatInput } from '../services/chat.service.js';

export const chatRoutes = Router();

chatRoutes.post('/', rateLimit('chat', 8, 60), async (req, res) => {
  const { shopId, message } = chatInput.parse(req.body);
  try {
    const reply = await answer(shopId, message);
    if (reply === null) {
      res.status(404).json({ error: 'Shop not found.' });
      return;
    }
    res.json({ reply });
  } catch (err) {
    console.error('Chat failed:', (err as Error).message);
    res.status(503).json({ error: 'The assistant is busy. Please try again shortly.' });
  }
});