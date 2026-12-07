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

const isTestEnv = (): boolean => process.env.NODE_ENV === 'test';

export const globalRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  skip: isTestEnv,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

export const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  skip: isTestEnv,
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});

export const betRateLimit = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  skip: isTestEnv,
  keyGenerator: (req) => (req.user ? `user:${req.user.id}` : req.ip ?? 'unknown'),
  standardHeaders: true,
  legacyHeaders: false,
  handler: rateLimitHandler,
});
