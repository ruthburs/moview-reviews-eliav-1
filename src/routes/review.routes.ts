import { Router } from 'express';
import type { Container } from '../container';
import { ReviewController } from '../controllers/review.controller';
import { authenticate } from '../middlewares/auth';

/** Ownership rules (author or admin) are checked by the service. */
export function reviewRoutes({ authService, reviewService }: Container): Router {
  const controller = new ReviewController(reviewService);
  const signedIn = authenticate(authService);

  return Router()
    .get('/movies/:movieId/reviews', controller.listByMovie)
    .post('/movies/:movieId/reviews', signedIn, controller.create)
    .get('/reviews/:id', controller.get)
    .patch('/reviews/:id', signedIn, controller.update)
    .delete('/reviews/:id', signedIn, controller.delete);
}
