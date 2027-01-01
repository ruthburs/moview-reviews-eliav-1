import { ConflictError } from '../../src/errors/app-error';
import { MovieRepository } from '../../src/repositories/movie.repository';
import { ReviewRepository } from '../../src/repositories/review.repository';
import { UserRepository } from '../../src/repositories/user.repository';
import { ReviewService } from '../../src/services/review.service';
import type { Actor } from '../../src/types/domain';
import { useTestDatabase } from '../helpers/database';
import { inception } from '../helpers/movies';

describe('ReviewService with a real database', () => {
  useTestDatabase();
  const users = new UserRepository();
  const movies = new MovieRepository();
  const service = new ReviewService(new ReviewRepository(), movies);

  const createActors = (count: number): Promise<Actor[]> =>
    Promise.all(
      Array.from({ length: count }, (_, n) =>
        users.create({ name: `User ${n}`, email: `u${n}@example.com`, passwordHash: 'x', role: 'user' }),
      ),
    );

  it('accepts one review per user and movie, even when sent twice at once', async () => {
    const { id } = await movies.create(inception);
    const [dana] = await createActors(1);
    const send = () => service.create(dana!, id, { rating: 8, text: 'Great' });
    const results = await Promise.allSettled([send(), send(), send()]);

    const errors = results.flatMap((r) => (r.status === 'rejected' ? [r.reason] : []));
    expect(errors).toHaveLength(2);
    errors.forEach((error) => expect(error).toBeInstanceOf(ConflictError));
    expect(await movies.findById(id)).toMatchObject({ averageRating: 8, reviewCount: 1 });
  });

  it('keeps totals exact through simultaneous creates, edits and repeated deletes', async () => {
    const { id } = await movies.create(inception);
    const actors = await createActors(6);
    const created = await Promise.all(
      actors.map((actor, n) => service.create(actor, id, { rating: n + 1, text: 'ok' })),
    );
    expect(await movies.findById(id)).toMatchObject({ averageRating: 3.5, reviewCount: 6 });

    await Promise.allSettled([
      service.update(actors[0]!, created[0]!.id, { rating: 10 }),
      service.update(actors[0]!, created[0]!.id, { rating: 10 }),
      service.delete(actors[5]!, created[5]!.id),
      service.delete(actors[5]!, created[5]!.id),
    ]);
    // 10 + 2 + 3 + 4 + 5 = 24 over 5 reviews
    expect(await movies.findById(id)).toMatchObject({ averageRating: 4.8, reviewCount: 5 });
  });
});
