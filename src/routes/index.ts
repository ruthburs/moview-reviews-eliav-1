import { Router } from 'express';
import type { Container } from '../container';
import { authRoutes } from './auth.routes';
import { movieRoutes } from './movie.routes';
import { reviewRoutes } from './review.routes';
import { userRoutes } from './user.routes';

export function apiRoutes(container: Container, authRateLimit: number): Router {
  return Router()
    .use('/auth', authRoutes(container, authRateLimit))
    .use('/movies', movieRoutes(container))
    .use(reviewRoutes(container))
    .use('/users', userRoutes(container));
}
