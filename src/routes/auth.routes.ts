import { Router } from 'express';
import type { Container } from '../container';
import { AuthController } from '../controllers/auth.controller';
import { authenticate } from '../middlewares/auth';
import { authRateLimiter } from '../middlewares/rate-limit';

export function authRoutes({ authService }: Container, rateLimit: number): Router {
  const controller = new AuthController(authService);
  const limiter = authRateLimiter(rateLimit);

  return Router()
    .post('/register', limiter, controller.register)
    .post('/login', limiter, controller.login)
    .get('/me', authenticate(authService), controller.me);
}
