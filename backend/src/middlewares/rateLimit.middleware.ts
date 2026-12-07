import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';

function rateLimitHandler(req: Request, res: Response): void {
  res.status(429).json({
    success: false,
    error: 'TOO_MANY_REQUESTS',
    message: 'Limite de requisições excedido. Tente novamente mais tarde.',
    requestId: req.requestId ?? 'unknown',
  });
}

export const globalRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

export const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

export const betRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  keyGenerator: (req) => (req.user ? `user:${req.user.id}` : req.ip ?? 'unknown'),
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});
