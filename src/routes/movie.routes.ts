import { Router } from 'express';
import type { Container } from '../container';
import { MovieController } from '../controllers/movie.controller';
import { authenticate, requireRole } from '../middlewares/auth';

export function movieRoutes({ authService, movieService }: Container): Router {
  const controller = new MovieController(movieService);
  const adminOnly = [authenticate(authService), requireRole('admin')];

  return Router()
    .get('/', controller.list)
    .get('/:id', controller.get)
    .post('/', adminOnly, controller.create)
    .patch('/:id', adminOnly, controller.update)
    .delete('/:id', adminOnly, controller.delete);
}
