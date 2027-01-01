import rateLimit from 'express-rate-limit';
import { AppError } from '../errors/app-error';

/** Slows down password guessing and mass registration, per IP address. */
export const authRateLimiter = (limit: number) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    handler: (_req, _res, next) =>
      next(new AppError(429, 'TOO_MANY_REQUESTS', 'Too many attempts, please try again later')),
  });
