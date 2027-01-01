import { ForbiddenError, NotFoundError } from '../errors/app-error';
import type { MovieRepository } from '../repositories/movie.repository';
import type { ReviewListing, ReviewRepository } from '../repositories/review.repository';
import type { Actor, Page, Review, ReviewData } from '../types/domain';

export class ReviewService {
  constructor(
    private readonly reviews: ReviewRepository,
    private readonly movies: MovieRepository,
  ) {}

  async listByMovie(movieId: string, listing: ReviewListing): Promise<Page<Review>> {
    await this.assertMovieExists(movieId);
    return this.reviews.listByMovie(movieId, listing);
  }

  async get(id: string): Promise<Review> {
    const review = await this.reviews.findById(id);
    if (!review) throw new NotFoundError('Review');
    return review;
  }

  async create(actor: Actor, movieId: string, data: ReviewData): Promise<Review> {
    await this.assertMovieExists(movieId);
    const review = await this.reviews.create({ ...data, movieId, authorId: actor.id });
    const movieStillExists = await this.movies.applyRatingChange(movieId, { sum: data.rating, count: 1 });
    if (!movieStillExists) {
      await this.reviews.delete(review.id);
      throw new NotFoundError('Movie');
    }
    return review;
  }

  /** Only the author may change a review's words or rating; admins can delete, not rewrite. */
  async update(actor: Actor, id: string, changes: Partial<ReviewData>): Promise<Review> {
    const review = await this.get(id);
    if (review.author.id !== actor.id) throw new ForbiddenError('You can only edit your own reviews');

    const updated = await this.reviews.update(id, changes);
    if (!updated) throw new NotFoundError('Review');

    const difference = (changes.rating ?? updated.previousRating) - updated.previousRating;
    if (difference !== 0) {
      await this.movies.applyRatingChange(review.movieId, { sum: difference, count: 0 });
    }
    return this.get(id);
  }

  async delete(actor: Actor, id: string): Promise<void> {
    const review = await this.get(id);
    if (actor.role !== 'admin' && review.author.id !== actor.id) {
      throw new ForbiddenError('You can only delete your own reviews');
    }
    if (!(await this.remove(id))) throw new NotFoundError('Review');
  }

  async deleteAllByAuthor(authorId: string): Promise<void> {
    for (const id of await this.reviews.findIdsByAuthor(authorId)) await this.remove(id);
  }

  private async remove(id: string): Promise<boolean> {
    const deleted = await this.reviews.delete(id);
    if (!deleted) return false;
    await this.movies.applyRatingChange(deleted.movieId, { sum: -deleted.rating, count: -1 });
    return true;
  }

  private async assertMovieExists(movieId: string): Promise<void> {
    if (!(await this.movies.findById(movieId))) throw new NotFoundError('Movie');
  }
}
