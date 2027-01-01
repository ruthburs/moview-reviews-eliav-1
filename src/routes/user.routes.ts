import { Router } from 'express';
import type { Container } from '../container';
import { UserController } from '../controllers/user.controller';
import { authenticate, requireRole } from '../middlewares/auth';

export function userRoutes({ authService, userService }: Container): Router {
  const controller = new UserController(userService);

  return Router()
    .use(authenticate(authService))
    .get('/', requireRole('admin'), controller.list)
    .get('/:id', controller.get) // self or admin, checked by the service
    .patch('/:id/role', requireRole('admin'), controller.changeRole)
    .delete('/:id', controller.delete); // self or admin, checked by the service
}
