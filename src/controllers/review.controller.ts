import type { RequestHandler } from 'express';
import { currentUser } from '../middlewares/auth';
import { idParams } from '../schemas/common.schema';
import { createReviewBody, listReviewsQuery, movieIdParams, updateReviewBody } from '../schemas/review.schema';
import type { ReviewService } from '../services/review.service';
import { toPageResponse } from '../utils/paginate';
import { validate } from '../utils/validate';

export class ReviewController {
  constructor(private readonly reviews: ReviewService) {}

  listByMovie: RequestHandler = async (req, res) => {
    const { movieId } = validate(movieIdParams, req.params);
    const query = validate(listReviewsQuery, req.query);
    res.json(toPageResponse(await this.reviews.listByMovie(movieId, query), query));
  };

  create: RequestHandler = async (req, res) => {
    const { movieId } = validate(movieIdParams, req.params);
    const data = validate(createReviewBody, req.body);
    const review = await this.reviews.create(currentUser(res), movieId, data);
    res.status(201).location(`/api/v1/reviews/${review.id}`).json({ data: review });
  };

  get: RequestHandler = async (req, res) => {
    const { id } = validate(idParams, req.params);
    res.json({ data: await this.reviews.get(id) });
  };

  update: RequestHandler = async (req, res) => {
    const { id } = validate(idParams, req.params);
    const changes = validate(updateReviewBody, req.body);
    res.json({ data: await this.reviews.update(currentUser(res), id, changes) });
  };

  delete: RequestHandler = async (req, res) => {
    const { id } = validate(idParams, req.params);
    await this.reviews.delete(currentUser(res), id);
    res.status(204).end();
  };
}
