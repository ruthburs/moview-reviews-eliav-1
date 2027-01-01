import { ForbiddenError, NotFoundError } from '../../src/errors/app-error';
import type { MovieRepository } from '../../src/repositories/movie.repository';
import type { ReviewRepository } from '../../src/repositories/review.repository';
import { ReviewService } from '../../src/services/review.service';
import type { Actor, Review } from '../../src/types/domain';

const author: Actor = { id: 'author', role: 'user' };
const stranger: Actor = { id: 'stranger', role: 'user' };
const admin: Actor = { id: 'admin', role: 'admin' };

const review: Review = {
  id: 'r1', movieId: 'm1', author: { id: 'author', name: 'Dana' },
  rating: 6, text: 'Fine', createdAt: new Date(), updatedAt: new Date(),
};

function setup() {
  const reviews = {
    create: jest.fn().mockResolvedValue(review),
    findById: jest.fn().mockResolvedValue(review),
    update: jest.fn().mockResolvedValue({ previousRating: 6 }),
    delete: jest.fn().mockResolvedValue({ movieId: 'm1', rating: 6 }),
  };
  const movies = {
    findById: jest.fn().mockResolvedValue({ id: 'm1' }),
    applyRatingChange: jest.fn().mockResolvedValue(true),
  };
  const service = new ReviewService(
    reviews as unknown as ReviewRepository,
    movies as unknown as MovieRepository,
  );
  return { reviews, movies, service };
}

describe('ReviewService', () => {
  it('adds a new rating to the movie', async () => {
    const { service, movies } = setup();
    await service.create(author, 'm1', { rating: 6, text: 'Fine' });
    expect(movies.applyRatingChange).toHaveBeenCalledWith('m1', { sum: 6, count: 1 });
  });

  it('does not review a movie that does not exist', async () => {
    const { service, movies, reviews } = setup();
    movies.findById.mockResolvedValueOnce(null);
    await expect(service.create(author, 'm1', { rating: 6, text: 'x' })).rejects.toBeInstanceOf(NotFoundError);
    expect(reviews.create).not.toHaveBeenCalled();
  });

  it('removes the review again if the movie is deleted meanwhile', async () => {
    const { service, movies, reviews } = setup();
    movies.applyRatingChange.mockResolvedValueOnce(false);
    await expect(service.create(author, 'm1', { rating: 6, text: 'x' })).rejects.toBeInstanceOf(NotFoundError);
    expect(reviews.delete).toHaveBeenCalledWith('r1');
  });

  it('applies only the difference when a rating is edited', async () => {
    const { service, movies } = setup();
    await service.update(author, 'r1', { rating: 9 });
    expect(movies.applyRatingChange).toHaveBeenCalledWith('m1', { sum: 3, count: 0 });
  });

  it('leaves the movie alone when only the text is edited', async () => {
    const { service, movies } = setup();
    await service.update(author, 'r1', { text: 'Better' });
    expect(movies.applyRatingChange).not.toHaveBeenCalled();
  });

  it.each([['another user', stranger], ['an admin', admin]])('does not let %s rewrite a review', async (_n, actor) => {
    const { service, reviews } = setup();
    await expect(service.update(actor, 'r1', { text: 'x' })).rejects.toBeInstanceOf(ForbiddenError);
    expect(reviews.update).not.toHaveBeenCalled();
  });

  it.each([['the author', author], ['an admin', admin]])('lets %s delete a review', async (_n, actor) => {
    const { service, movies } = setup();
    await service.delete(actor, 'r1');
    expect(movies.applyRatingChange).toHaveBeenCalledWith('m1', { sum: -6, count: -1 });
  });

  it('does not let another user delete a review', async () => {
    const { service, reviews } = setup();
    await expect(service.delete(stranger, 'r1')).rejects.toBeInstanceOf(ForbiddenError);
    expect(reviews.delete).not.toHaveBeenCalled();
  });
});
